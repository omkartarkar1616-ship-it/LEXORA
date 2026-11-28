import { supabase } from './database.js';

async function loadWebsiteContent() {

    try {

        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'website_content')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            console.log('No published website content is available yet.');

            const privacyElement = document.getElementById('publicPrivacy');

            if (privacyElement) {
                privacyElement.textContent =
                    'Privacy information is currently unavailable.';
            }

            return;
        }

        const content = data.content || {};

        const contentFields = {
            homeIntroduction: 'homeIntroduction',
            welcomeMessage: 'welcomeMessage',
            websiteInformation: 'websiteInformation',
            professionalNotice: 'professionalNotice',
            publicPrivacy: 'privacyNotice'
        };

        Object.entries(contentFields).forEach(([elementId, field]) => {

            const element = document.getElementById(elementId);

            if (element && content[field]) {
                element.textContent = content[field];
            }

        });

    } catch (error) {

        console.error('Website content loading error:', error);

    }

}

loadWebsiteContent();