import { supabase } from './database.js';

const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');
const togglePassword = document.getElementById('togglePassword');
const passwordInput = document.getElementById('password');
const loginButton = loginForm.querySelector('.login-button');
const forgotPassword = document.getElementById('forgotPassword');

forgotPassword.addEventListener('click', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();

    if (!email) {
        loginMessage.textContent = 'Please enter your email address first.';
        loginMessage.className = 'login-message error';
        return;
    }

    forgotPassword.textContent = 'Sending...';

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/reset-password.html`
    });

    if (error) {
        loginMessage.textContent = error.message;
        loginMessage.className = 'login-message error';
    } else {
        loginMessage.textContent = 'If the account exists, a password reset email has been sent. Check your inbox.';
        loginMessage.className = 'login-message success';
    }

    forgotPassword.textContent = 'Forgot password?';
});

// Show or hide password
togglePassword.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';

    passwordInput.type = isPassword ? 'text' : 'password';
    togglePassword.textContent = isPassword ? 'Hide' : 'Show';
});

// Administrator sign-in
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = passwordInput.value;

    loginMessage.textContent = '';
    loginMessage.className = 'login-message';

    loginButton.disabled = true;
    loginButton.textContent = 'Signing in...';

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            throw error;
        }

        if (!data.user) {
            throw new Error('Unable to verify administrator account.');
        }

        // Verify that the signed-in user has an administrator profile
        const { data: admin, error: adminError } = await supabase
            .from('admin_profiles')
            .select('id, full_name, role')
            .eq('id', data.user.id)
            .single();

        if (adminError || !admin) {
            await supabase.auth.signOut();
            throw new Error('This account does not have administrator access.');
        }

        loginMessage.textContent = 'Login successful. Opening dashboard...';
        loginMessage.classList.add('success');

        window.location.href = './dashboard.html';

    } catch (error) {

        loginMessage.textContent = error.message || 'Login failed. Please try again.';
        loginMessage.classList.add('error');

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = 'Sign In';

    }
});