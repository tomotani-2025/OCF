/**
 * Page Text Loader
 * Loads editable text blocks (set in Admin > Page Text) into any
 * element on the page marked with data-editable="<block id>".
 */

(async function() {
    'use strict';

    const page = document.body.getAttribute('data-text-page');
    if (!page) return;

    if (typeof pageTextAPI === 'undefined') {
        console.error('pageTextAPI not available. Make sure supabase-client.js is loaded first.');
        return;
    }

    try {
        const blocks = await pageTextAPI.getByPage(page);

        blocks.forEach(block => {
            if (!block.content) return;
            const el = document.querySelector(`[data-editable="${block.id}"]`);
            if (el) {
                el.textContent = block.content;
            }
        });
    } catch (error) {
        console.error('Error loading page text:', error);
    }
})();
