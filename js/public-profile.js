import { supabase } from './database.js';

const profileContainer = document.getElementById('publicProfile');

async function loadPublicProfile() {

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

        profileContainer.replaceChildren();

        const details = [
            ['Full Name', profile.fullName],
            ['Professional Title', profile.professionalTitle],
            ['Biography', profile.biography],
            ['Enrolment Number', profile.enrolmentNumber],
            ['Enrolment Date', profile.enrolmentDate],
            ['State Bar Council', profile.stateBarCouncil],
            ['Qualifications', profile.qualifications],
            ['Bar Association', profile.barAssociation],
            ['Chamber Address', profile.chamberAddress],
            ['Official Email', profile.officialEmail],
            ['Phone Number', profile.phoneNumber]
        ];

        details.forEach(([label, value]) => {

            if (!value) return;

            const item = document.createElement('div');
            item.className = 'profile-detail';

            const heading = document.createElement('h3');
            heading.textContent = label;

            const paragraph = document.createElement('p');
            paragraph.textContent = value;

            item.append(heading, paragraph);

            profileContainer.appendChild(item);

        });

    } catch (error) {

        console.error('Public profile loading error:', error);

        profileContainer.textContent =
            'Unable to load professional information at this time.';

    }

}

loadPublicProfile();