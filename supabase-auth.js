/**
 * MindWeave Supabase Authentication & Email Collection Module
 * Handles user registration, login, and email collection for newsletters
 * WITH STRICT AUTH GUARD - No access without login and email verification
 */

// Initialize Supabase Client
const SUPABASE_URL = window.ENV?.SUPABASE_URL || 'https://mtirzcuntupkuavmjtcv.supabase.co';
const SUPABASE_ANON_KEY = window.ENV?.SUPABASE_ANON_KEY || '';

// Create Supabase client
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================
// 0. AUTH GUARD - BLOCK ALL ACCESS UNTIL LOGIN
// ============================================

/**
 * Check if user is authenticated and email is verified
 */
async function checkAuthStatus() {
    try {
        // Read the persisted session first. This avoids redirecting a valid user away from
        // protected pages when a transient network check to Auth is slow or unavailable.
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        const user = session?.user;
        if (error || !user) {
            return { authenticated: false, verified: false };
        }

        const isEmailConfirmed = Boolean(user.email_confirmed_at);
        return {
            authenticated: true,
            verified: isEmailConfirmed,
            user
        };
    } catch (error) {
        console.error('Auth check error:', error);
        return { authenticated: false, verified: false };
    }
}

/**
 * Hide all content and show auth modal if user is not authenticated
 */
async function enforceAuthGuard() {
    const authStatus = await checkAuthStatus();
    const path = window.location.pathname;
    const protectedPages = ['dashboard.html', 'creators.html', 'cart.html', 'ai-ops.html'];
    const isProtected = protectedPages.some(p => path.endsWith(p));
    
    if (!authStatus.authenticated) {
        if (isProtected) {
            // Protect internal pages: hide content and show login
            document.body.style.display = 'none';
            window.location.href = 'login.html';
        }
    } else if (!authStatus.verified) {
        // User logged in but email not verified
        showVerificationPendingModal(authStatus.user.email);
    } else {
        // User authenticated and email verified - show content
        document.body.style.display = 'block';
        const modal = document.getElementById('authModal');
        if (modal) modal.style.display = 'none';
        const mainContent = document.querySelector('main') || document.querySelector('.container');
        if (mainContent) mainContent.style.display = 'block';
    }
}

/**
 * Show modal for pending email verification
 */
function showVerificationPendingModal(email) {
    const modal = document.getElementById('verificationModal');
    if (!modal) {
        // Create verification modal if it doesn't exist
        const verificationHTML = `
            <div id="verificationModal" style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.7);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 9999;
            ">
                <div style="
                    background: white;
                    padding: 40px;
                    border-radius: 10px;
                    text-align: center;
                    max-width: 500px;
                    direction: rtl;
                ">
                    <h2 style="color: #0000FF; margin-bottom: 20px;">تحقق من بريدك الإلكتروني</h2>
                    <p style="font-size: 18px; margin-bottom: 20px;">
                        تم إرسال رابط التفعيل إلى: <strong>${email}</strong>
                    </p>
                    <p style="color: #666; margin-bottom: 30px;">
                        يرجى التحقق من بريدك الإلكتروني والنقر على رابط التفعيل لتفعيل حسابك والوصول إلى المنصة.
                    </p>
                    <button onclick="location.reload();" style="
                        background: #0000FF;
                        color: white;
                        border: none;
                        padding: 12px 30px;
                        border-radius: 5px;
                        cursor: pointer;
                        font-size: 16px;
                    ">تحديث الصفحة</button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', verificationHTML);
    } else {
        modal.style.display = 'flex';
    }
    
    // Hide main content
    const mainContent = document.querySelector('main') || document.querySelector('.container');
    if (mainContent) mainContent.style.display = 'none';
}

// ============================================
// 1. USER AUTHENTICATION FUNCTIONS
// ============================================

/**
 * Sign up a new user
 */
function getFriendlyAuthMessage(error) {
    const message = String(error?.message || error || '').toLowerCase();
    if (message.includes('already registered') || message.includes('already been registered')) return 'هذا البريد الإلكتروني مسجل مسبقاً. جرّب تسجيل الدخول أو استعادة كلمة المرور.';
    if (message.includes('invalid email') || message.includes('validate email address') || message.includes('invalid format')) return 'يرجى إدخال بريد إلكتروني صحيح، من دون مسافات أو رموز زائدة.';
    if (message.includes('password') && (message.includes('6') || message.includes('short'))) return 'يجب أن تتكون كلمة المرور من 6 أحرف أو أكثر.';
    if (message.includes('rate limit') || message.includes('too many')) return 'تم تجاوز عدد المحاولات. انتظر قليلاً ثم حاول مرة أخرى.';
    if (message.includes('redirect')) return 'تعذر إعداد رابط التفعيل. تواصل مع إدارة المنصة لإضافة رابط الموقع إلى إعدادات Supabase.';
    return error?.message || 'تعذر إتمام العملية. حاول مرة أخرى.';
}

/**
 * Sign up a new user. The account is created first; profile/newsletter writes are best-effort
 * so a missing table or restrictive RLS policy cannot make a valid account appear to fail.
 */
async function signUpUser(email, password, fullName) {
    const normalizedEmail = String(email || '').trim().toLowerCase().replace(/\s+/g, '');
    const normalizedName = String(fullName || '').trim();
    try {
        if (!normalizedEmail || !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
            return { success: false, message: 'يرجى إدخال بريد إلكتروني صحيح.' };
        }
        if (!password || password.length < 6) {
            return { success: false, message: 'يجب أن تتكون كلمة المرور من 6 أحرف أو أكثر.' };
        }

        const redirectTo = new URL('auth-callback.html', window.location.origin).href;
        const { data: authData, error: authError } = await supabaseClient.auth.signUp({
            email: normalizedEmail,
            password,
            options: {
                emailRedirectTo: redirectTo,
                data: { full_name: normalizedName }
            }
        });

        if (authError) {
            console.error('Auth Error:', authError);
            return { success: false, message: getFriendlyAuthMessage(authError) };
        }
        if (!authData?.user) {
            return { success: false, message: 'لم يتم إنشاء الحساب. تأكد من إعدادات Supabase ثم حاول مرة أخرى.' };
        }

        // The database trigger creates the profile atomically with auth.users. Avoid a second
        // browser-side upsert because email confirmation normally returns no authenticated session.

        // Account registration does not subscribe the user to marketing messages by itself.

        const needsVerification = !authData.session;
        return {
            success: true,
            needsVerification,
            message: needsVerification
                ? 'تم إنشاء الحساب. افتح رسالة التفعيل في بريدك الإلكتروني ثم سجّل الدخول.'
                : 'تم إنشاء الحساب وتسجيل الدخول بنجاح.',
            user: authData.user
        };
    } catch (error) {
        console.error('Sign up error:', error);
        return { success: false, message: getFriendlyAuthMessage(error) };
    }
}

/**
 * Sign in an existing user
 */
async function signInUser(email, password) {
    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            console.error('Sign in error:', error.message);
            return { success: false, message: error.message };
        }

        // Check if email is verified
        if (!data.user.email_confirmed_at) {
            return { 
                success: false, 
                message: 'يرجى تفعيل حسابك عبر البريد الإلكتروني أولاً.',
                user: data.user
            };
        }

        return { 
            success: true, 
            message: 'تم تسجيل الدخول بنجاح!',
            user: data.user
        };
    } catch (error) {
        console.error('Sign in error:', error);
        return { success: false, message: error.message };
    }
}

/**
 * Sign out current user
 */
async function signOutUser() {
    try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) {
            console.error('Sign out error:', error.message);
            return { success: false, message: error.message };
        }
        return { success: true, message: 'تم تسجيل الخروج بنجاح!' };
    } catch (error) {
        console.error('Sign out error:', error);
        return { success: false, message: error.message };
    }
}

/**
 * Get current user session
 */
async function getCurrentUser() {
    try {
        // Use the browser's persisted Supabase session for immediate, consistent UI state.
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error || !session?.user) {
            if (error) console.error('Get user error:', error.message);
            return null;
        }
        return session.user;
    } catch (error) {
        console.error('Get user error:', error);
        return null;
    }
}

// ============================================
// 2. EMAIL COLLECTION FUNCTIONS
// ============================================

/**
 * Newsletter retry queue (2026-12-23).
 * A consented signup that cannot reach Supabase is stored on this device
 * ONLY after the local write actually succeeds, then retried on page load
 * and when connectivity returns: dedupe by email, cap 20, max 5 attempts
 * with exponential backoff, removed only after the RPC succeeds and the
 * confirmation email is sent (or the address is already confirmed, or
 * the attempt budget is exhausted). "queued" is never reported for an
 * email that was not really saved.
 */
const MW_PENDING_KEY = 'mw_pending_subscribers';
const MW_PENDING_CAP = 20;
const MW_PENDING_MAX_ATTEMPTS = 5;
let mwPendingProcessing = false;
let mwPendingTimer = null;

function mwNormalizeSource(source) {
    return String(source || 'website').toLowerCase().replace(/[^a-z0-9_-]/g, '_').slice(0, 80) || 'website';
}

function mwReadPendingQueue() {
    try {
        const raw = JSON.parse(localStorage.getItem(MW_PENDING_KEY) || '[]');
        if (!Array.isArray(raw)) return [];
        const seen = new Set();
        const queue = [];
        for (const item of raw) {
            const email = String(item?.email || '').trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email) || item?.consent !== true || seen.has(email)) continue;
            seen.add(email);
            queue.push({
                email,
                source: mwNormalizeSource(item.source),
                consent: true,
                date: item.date || new Date().toISOString(),
                attempts: Math.min(Math.max(parseInt(item.attempts, 10) || 0, 0), MW_PENDING_MAX_ATTEMPTS),
                nextRetryAt: Number(item.nextRetryAt) || 0
            });
            if (queue.length >= MW_PENDING_CAP) break;
        }
        return queue;
    } catch (e) {
        return [];
    }
}

function mwWritePendingQueue(queue) {
    try {
        localStorage.setItem(MW_PENDING_KEY, JSON.stringify(queue.slice(0, MW_PENDING_CAP)));
        return true;
    } catch (e) {
        return false;
    }
}

/** Returns true only when the email is really stored in the local queue. */
function mwEnqueuePendingSubscriber(email, source) {
    const queue = mwReadPendingQueue();
    const existing = queue.find(item => item.email === email);
    if (existing) {
        existing.source = mwNormalizeSource(source);
        existing.attempts = 0;
        existing.nextRetryAt = 0;
        return mwWritePendingQueue(queue);
    }
    if (queue.length >= MW_PENDING_CAP) return false;
    queue.push({
        email,
        source: mwNormalizeSource(source),
        consent: true,
        date: new Date().toISOString(),
        attempts: 0,
        nextRetryAt: 0
    });
    return mwWritePendingQueue(queue);
}

function mwRemovePendingSubscriber(email) {
    const queue = mwReadPendingQueue().filter(item => item.email !== email);
    mwWritePendingQueue(queue);
}

function mwSchedulePendingRetry() {
    if (mwPendingTimer) { clearTimeout(mwPendingTimer); mwPendingTimer = null; }
    const queue = mwReadPendingQueue().filter(item => item.attempts < MW_PENDING_MAX_ATTEMPTS);
    if (!queue.length) return;
    const nextAt = Math.min(...queue.map(item => item.nextRetryAt || 0));
    const delay = Math.max(0, Math.min(nextAt - Date.now(), 30 * 60 * 1000));
    mwPendingTimer = setTimeout(() => { mwProcessPendingSubscribers(); }, delay + 250);
}

async function mwSubscribeRpc(email, source) {
    const { data, error } = await supabaseClient.rpc('subscribe_to_newsletter', {
        p_email: email,
        p_source: mwNormalizeSource(source),
        p_consent: true
    });
    if (error) throw error;
    return data;
}

/** Ask the Edge Function to email the double opt-in confirmation link. */
async function mwRequestConfirmation(email) {
    try {
        const pageLang = (document.documentElement.lang || 'ar').slice(0, 2);
        const confRes = await fetch('https://mtirzcuntupkuavmjtcv.supabase.co/functions/v1/request-confirmation', {
            method: 'POST',
            headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, lang: pageLang === 'ar' ? 'ar' : 'en' })
        });
        const confJson = await confRes.json().catch(() => ({}));
        return confJson.sent === true;
    } catch (e) { return false; }
}

/** Retry due queue items; delete each only after its RPC succeeds AND,
 *  for a pending subscriber, the confirmation email was really sent
 *  (or the address was already confirmed). Otherwise keep it queued. */
async function mwProcessPendingSubscribers() {
    if (mwPendingProcessing) return;
    mwPendingProcessing = true;
    try {
        let queue = mwReadPendingQueue();
        const now = Date.now();
        for (const item of [...queue]) {
            if (item.attempts >= MW_PENDING_MAX_ATTEMPTS) continue;
            if (item.nextRetryAt && item.nextRetryAt > now) continue;
            try {
                await mwSubscribeRpc(item.email, item.source);
                // Generic RPC: status never reveals confirmed/pending, so
                // always ask for confirmation; the Edge Function sends
                // only to pending addresses and answers generically.
                if (!(await mwRequestConfirmation(item.email))) {
                    const err = new Error('confirmation email not sent yet');
                    err.confirmationPending = true;
                    throw err;
                }
                queue = queue.filter(entry => entry.email !== item.email);
            } catch (error) {
                item.attempts += 1;
                // Confirmation emails are rate-limited to one per address
                // per 10 minutes, so wait past that window before retrying.
                // Other failures: 30s, 60s, 120s, 240s, then budget ends.
                item.nextRetryAt = Date.now() + (error?.confirmationPending
                    ? 11 * 60 * 1000
                    : Math.min(30 * 1000 * Math.pow(2, item.attempts - 1), 30 * 60 * 1000));
                if (item.attempts >= MW_PENDING_MAX_ATTEMPTS) {
                    queue = queue.filter(entry => entry.email !== item.email);
                }
            }
            mwWritePendingQueue(queue);
        }
        // Drop exhausted leftovers from older queue formats.
        mwWritePendingQueue(queue.filter(item => item.attempts < MW_PENDING_MAX_ATTEMPTS));
    } finally {
        mwPendingProcessing = false;
        mwSchedulePendingRetry();
    }
}

if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { mwProcessPendingSubscribers(); });
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { mwProcessPendingSubscribers(); });
    } else {
        mwProcessPendingSubscribers();
    }
}

/**
 * Subscribe user to newsletter
 */
async function subscribeToNewsletter(email, source = 'website', consent = false) {
    const normalizedEmail = String(email || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        return { success: false, message: 'يرجى إدخال بريد إلكتروني صحيح.' };
    }
    if (consent !== true) {
        return { success: false, message: 'يرجى الموافقة على استلام رسائل النشرة أولاً.' };
    }
    try {
        await mwSubscribeRpc(normalizedEmail, source);
        mwRemovePendingSubscriber(normalizedEmail);
        // Generic response (anti-enumeration): never reveal whether this
        // address was already confirmed, pending, or new. Always request
        // the double opt-in email; server-side it is sent only when the
        // address is pending. The wording stays truthful either way.
        const confirmationSent = await mwRequestConfirmation(normalizedEmail);
        if (!confirmationSent) {
            // Keep a retry queued, but the message must not reveal state.
            mwEnqueuePendingSubscriber(normalizedEmail, source);
            mwSchedulePendingRetry();
        }
        return { success: true, confirmationSent, alreadyConfirmed: false, message: '✅ تم استلام طلبك. إذا لم يكن اشتراكك مفعّلاً بعد، تحقق من بريدك واضغط رابط التأكيد لتفعيله (صالح 48 ساعة).', email: normalizedEmail };
    } catch (error) {
        console.error('Newsletter subscription error:', error?.message || error);
        if (mwEnqueuePendingSubscriber(normalizedEmail, source)) {
            mwSchedulePendingRetry();
            return { success: false, queued: true, message: 'لم يصل بريدك إلى الخادم بعد؛ حُفظ على هذا الجهاز فقط وستتم إعادة إرساله تلقائياً عند عودة الاتصال.' };
        }
        // Local save failed too: say so honestly and let the form keep the email.
        return { success: false, queued: false, message: 'تعذر حفظ البريد حالياً. حاول مرة أخرى.' };
    }
}

/**
 * Get all newsletter subscribers (for admin use)
 */
async function getNewsletterSubscribers() {
    try {
        const { data, error } = await supabaseClient
            .from('newsletter_subscribers')
            .select('*')
            .eq('is_active', true)
            .order('subscribed_at', { ascending: false });

        if (error) {
            console.error('Get subscribers error:', error.message);
            return { success: false, message: error.message };
        }

        return { success: true, data: data };
    } catch (error) {
        console.error('Get subscribers error:', error);
        return { success: false, message: error.message };
    }
}

/**
 * Send email notification to all subscribers
 */
async function sendNewsletterUpdate(subject, content, productName) {
    try {
        const subscribers = await getNewsletterSubscribers();
        
        if (!subscribers.success) {
            return { success: false, message: 'فشل في جلب المشتركين' };
        }

        const { data, error } = await supabaseClient.functions.invoke('send-newsletter', {
            body: {
                subscribers: subscribers.data,
                subject: subject,
                content: content,
                productName: productName,
            }
        });

        if (error) {
            console.error('Send newsletter error:', error.message);
            return { success: false, message: 'فشل في إرسال النشرة البريدية' };
        }

        return { 
            success: true, 
            message: `تم إرسال النشرة البريدية إلى ${subscribers.data.length} مشترك`,
            data: data
        };
    } catch (error) {
        console.error('Send newsletter error:', error);
        return { success: false, message: error.message };
    }
}

// ============================================
// 3. UI MODAL FUNCTIONS
// ============================================

/**
 * Show login/signup modal
 */
function showAuthModal(mode = 'login') {
    const modal = document.getElementById('authModal');
    if (!modal) {
        console.error('Auth modal not found in DOM');
        return;
    }

    const authForm = document.getElementById('authForm');
    const authTitle = document.getElementById('authTitle');
    const authSubmitBtn = document.getElementById('authSubmitBtn');
    const toggleAuthMode = document.getElementById('toggleAuthMode');

    if (mode === 'signup') {
        authTitle.textContent = 'إنشاء حساب جديد';
        authSubmitBtn.textContent = 'إنشاء الحساب';
        document.getElementById('fullNameField').style.display = 'block';
        toggleAuthMode.innerHTML = 'هل لديك حساب بالفعل؟ <a href="#" onclick="showAuthModal(\'login\'); return false;">دخول</a>';
    } else {
        authTitle.textContent = 'تسجيل الدخول';
        authSubmitBtn.textContent = 'دخول';
        document.getElementById('fullNameField').style.display = 'none';
        toggleAuthMode.innerHTML = 'ليس لديك حساب؟ <a href="#" onclick="showAuthModal(\'signup\'); return false;">إنشاء حساب</a>';
    }

    authForm.dataset.mode = mode;
    modal.style.display = 'flex';
}

/**
 * Close auth modal
 */
function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Handle auth form submission
 */
async function handleAuthSubmit(event) {
    event.preventDefault();

    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const fullName = document.getElementById('authFullName')?.value.trim() || '';
    const mode = document.getElementById('authForm').dataset.mode;

    if (!email || !password) {
        alert('يرجى ملء جميع الحقول المطلوبة');
        return;
    }

    let result;
    if (mode === 'signup') {
        if (!fullName) {
            alert('يرجى إدخال اسمك الكامل');
            return;
        }
        result = await signUpUser(email, password, fullName);
    } else {
        result = await signInUser(email, password);
    }

    if (result.success) {
        alert(result.message);
        if (mode === 'signup') {
            showVerificationPendingModal(email);
        } else {
            closeAuthModal();
            window.location.href = 'dashboard.html';
        }
    } else {
        alert('خطأ: ' + result.message);
    }
}

/**
 * Update UI after successful authentication
 */
async function updateUIAfterAuth() {
    const user = await getCurrentUser();
    const authButtons = document.getElementById('authButtons');
    
    if (user) {
        // User is logged in
        if (authButtons) {
            authButtons.innerHTML = `
                <span>مرحباً، ${user.email}</span>
                <button onclick="signOutUser(); location.reload();" class="btn-logout">تسجيل الخروج</button>
            `;
        }
    } else {
        // User is not logged in
        if (authButtons) {
            authButtons.innerHTML = `
                <button onclick="showAuthModal('login')" class="btn-login">دخول</button>
                <button onclick="showAuthModal('signup')" class="btn-signup">إنشاء حساب</button>
            `;
        }
    }
}

// ============================================
// 4. INITIALIZATION
// ============================================

/**
 * Initialize auth system on page load with strict guard
 */
document.addEventListener('DOMContentLoaded', async () => {
    // ENFORCE AUTH GUARD - Block all access until authenticated
    await enforceAuthGuard();
    
    // Check if user is already logged in
    await updateUIAfterAuth();

    // Set up auth form handler
    const authForm = document.getElementById('authForm');
    if (authForm) {
        authForm.addEventListener('submit', handleAuthSubmit);
    }

    // Set up newsletter form handler
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('emailInput')?.value.trim();
            const consent = Boolean(document.getElementById('newsletterConsent')?.checked);
            if (email) {
                const result = await subscribeToNewsletter(email, 'website', consent);
                if (typeof window.showNotification === 'function') {
                    window.showNotification(result.success ? '✅' : '⚠️', result.message);
                } else {
                    const status = document.getElementById('newsletterStatus');
                    if (status) status.textContent = result.message;
                }
                if (result.success || result.queued) newsletterForm.reset(); // pending without confirmation email keeps the email for resend
            }
        });
    }

    // Listen for auth state changes
    supabaseClient.auth.onAuthStateChange(async (event, session) => {
        console.log('Auth state changed:', event);
        await enforceAuthGuard();
        await updateUIAfterAuth();
    });
});

// Export functions for external use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        signUpUser,
        signInUser,
        signOutUser,
        getCurrentUser,
        subscribeToNewsletter,
        getNewsletterSubscribers,
        sendNewsletterUpdate,
        showAuthModal,
        closeAuthModal,
        checkAuthStatus,
        enforceAuthGuard,
    };
}
