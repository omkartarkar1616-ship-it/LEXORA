import { supabase } from './database.js';

const profileContainer = document.getElementById('homeProfile');

async function loadHomeProfile() {
    if (!profileContainer) return;

    profileContainer.textContent = 'Loading professional information...';

    try {
        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'advocate_profile')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            profileContainer.textContent =
                'Professional profile information is currently unavailable.';
            return;
        }

        const profile = data.content || {};

        const details = [
            ['Full Name', profile.fullName],
            ['Professional Title', profile.professionalTitle],
            ['Biography', profile.biography],
            ['Qualifications', profile.qualifications],
            ['Enrolment Number', profile.enrolmentNumber],
            ['State Bar Council', profile.stateBarCouncil]
        ];

        profileContainer.replaceChildren();

        details.forEach(([label, value]) => {
            if (!value || !value.trim()) return;

            const item = document.createElement('div');
            item.className = 'profile-detail';

            const heading = document.createElement('h3');
            heading.textContent = label;

            const paragraph = document.createElement('p');
            paragraph.textContent = value;

            item.append(heading, paragraph);
            profileContainer.appendChild(item);
        });

        if (!profileContainer.children.length) {
            profileContainer.textContent =
                'Professional profile information is currently unavailable.';
        }

    } catch (error) {
        console.error('Homepage profile loading error:', error);

        profileContainer.textContent =
            'Unable to load professional information at this time.';
    }
}

loadHomeProfile();