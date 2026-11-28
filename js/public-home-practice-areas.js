import { supabase } from './database.js';

const container = document.getElementById('homePracticeAreas');

async function loadHomePracticeAreas() {
    if (!container) return;

    container.textContent = 'Loading practice areas...';

    try {
        const { data, error } = await supabase
            .from('site_content')
            .select('content')
            .eq('section_key', 'practice_areas')
            .eq('status', 'published')
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            container.textContent =
                'Practice area information is currently unavailable.';
            return;
        }

        const practiceAreas = data.content?.practiceAreas || '';

        const areas = practiceAreas
            .split('\n')
            .map(area => area.trim())
            .filter(Boolean);

        if (!areas.length) {
            container.textContent =
                'No practice area information is currently available.';
            return;
        }

        container.replaceChildren();

        areas.forEach(area => {
            const item = document.createElement('div');
            item.className = 'profile-detail';

            const heading = document.createElement('h3');
            heading.textContent = area;

            item.appendChild(heading);
            container.appendChild(item);
        });

    } catch (error) {
        console.error('Homepage practice areas loading error:', error);

        container.textContent =
            'Unable to load practice area information at this time.';
    }
}

loadHomePracticeAreas();