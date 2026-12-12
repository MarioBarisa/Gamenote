import { addIcon } from '@iconify/vue/offline';
import platforms from '../assets/icons/platforms.json';
import icons from '../assets/icons/ui.json';

export { Icon } from '@iconify/vue/offline';

addIcon('game-icons:gamepad', platforms['game-icons:gamepad']);
for (const [name, icon] of Object.entries(icons)) addIcon(name, icon);
