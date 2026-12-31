<template>
  <Icon :icon="platforms[iconName]" class="platform-icon" role="img" aria-hidden="false" :aria-label="name || $t('common.unknownPlatform')" />
</template>

<script>
import platforms from '../assets/icons/platforms.json';
import { Icon } from '@iconify/vue/offline';
import { computed } from 'vue';

const PLATFORM_ICONS = {
  'pc': 'mdi:desktop-classic',
  'pc (microsoft windows)': 'mdi:desktop-classic',
  'playstation 5': 'simple-icons:playstation5',
  'playstation 4': 'simple-icons:playstation4',
  'playstation': 'simple-icons:playstation',
  'xbox series x/s': 'simple-icons:xbox',
  'xbox series x|s': 'simple-icons:xbox',
  'xbox one': 'simple-icons:xbox',
  'xbox': 'simple-icons:xbox',
  'nintendo switch 2': 'gamenote:switch2',
  'nintendo switch': 'simple-icons:nintendoswitch',
  'steam': 'simple-icons:steam',
  'steamos': 'simple-icons:steam',
  'ios': 'simple-icons:apple',
  'ios/tvos': 'simple-icons:apple',
  'apple': 'simple-icons:apple',
  'mac': 'simple-icons:apple',
  'macos': 'simple-icons:apple',
  'mac os': 'simple-icons:apple',
  'os x': 'simple-icons:apple',
  'android': 'simple-icons:android',
  'linux': 'simple-icons:linux',
};

export function groupPlatforms(names) {
  const groups = new Map();
  for (const name of names) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const value = name.trim();
    const icon = PLATFORM_ICONS[value.toLowerCase()] || 'game-icons:gamepad';
    if (!groups.has(icon)) groups.set(icon, new Set());
    groups.get(icon).add(value);
  }
  const order = new Set([...Object.values(PLATFORM_ICONS), 'game-icons:gamepad']);
  return [...order]
    .filter(icon => groups.has(icon))
    .map(icon => {
      const labels = [...groups.get(icon)];
      return { platform: icon === 'game-icons:gamepad' ? 'Other' : labels[0], label: labels.join(', ') };
    });
}

export default {
  name: 'PlatformIcon',
  components: { Icon },
  props: {
    name: {
      type: String,
      default: ''
    }
  },
  setup(props) {
    const iconName = computed(() => {
      if (!props.name) return 'game-icons:gamepad';
      const key = props.name.toLowerCase();
      return PLATFORM_ICONS[key] || 'game-icons:gamepad';
    });

    return { iconName, platforms };
  }
};
</script>