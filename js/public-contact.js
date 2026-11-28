import { supabase } from './database.js';

const contactContainer = document.getElementById('publicContact');

async function loadPublicContact() {

    if (!contactContainer) return;

    contactContainer.textContent = 'Loading contact information...';

    try {

        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'advocate_profile')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            contactContainer.textContent =
                'Professional contact information is currently unavailable.';
            return;
        }

        const profile = data.content || {};

        const contactDetails = [
            ['Chamber Address', profile.chamberAddress],
            ['Official Email', profile.officialEmail],
            ['Phone Number', profile.phoneNumber]
        ];

        contactContainer.replaceChildren();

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
            contactContainer.appendChild(item);

        });

        if (!hasDetails) {
            contactContainer.textContent =
                'Professional contact information is currently unavailable.';
        }

    } catch (error) {

        console.error('Public contact loading error:', error);

        contactContainer.textContent =
            'Unable to load contact information at this time.';

    }

}

loadPublicContact();