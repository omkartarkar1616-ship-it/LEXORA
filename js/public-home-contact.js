import { supabase } from './database.js';

const container = document.getElementById('homeContact');

async function loadHomeContact() {
    if (!container) return;

    container.textContent = 'Loading contact information...';

    try {
        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'advocate_profile')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            container.textContent =
                'Professional contact information is currently unavailable.';
            return;
        }

        const profile = data.content || {};

        const contactDetails = [
            ['Chamber Address', profile.chamberAddress],
            ['Official Email', profile.officialEmail],
            ['Phone Number', profile.phoneNumber]
        ];

        container.replaceChildren();

        let hasDetails = false;

        contactDetails.forEach(([label, value]) => {
            if (!value || !value.trim()) return;

            hasDetails = true;

            const item = document.createElement('div');
            item.className = 'profile-detail';

            const heading = document.createElement('h3');
            heading.textContent = label;

            const paragraph = document.createElement('p');
            paragraph.textContent = value;

            item.append(heading, paragraph);
            container.appendChild(item);
        });

        if (!hasDetails) {
            container.textContent =
                'Professional contact information is currently unavailable.';
        }

    } catch (error) {
        console.error('Homepage contact loading error:', error);

        container.textContent =
            'Unable to load contact information at this time.';
    }
}

loadHomeContact();