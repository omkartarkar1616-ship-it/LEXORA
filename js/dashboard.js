import { supabase } from './database.js';

const adminName = document.getElementById('adminName');
const logoutButton = document.getElementById('logoutButton');

async function loadDashboard() {

    const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !session) {
        window.location.replace('./admin.html');
        return;
    }

    const user = session.user;

    const { data: admin, error: adminError } = await supabase
        .from('admin_profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .single();

    if (adminError || !admin) {
        await supabase.auth.signOut();
        window.location.replace('./admin.html');
        return;
    }

    adminName.textContent =
        `Welcome, ${admin.full_name} (${admin.role})`;
}

logoutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.replace('./admin.html');
});

loadDashboard();