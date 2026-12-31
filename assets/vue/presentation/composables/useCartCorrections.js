import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { issueNotices } from '../../i18n/cartNotices.js';

export function useCartCorrections(customerChanges, total) {
    const { t, locale } = useI18n();
    const issues = ref([]);
    const refused = ref(false);
    const texts = computed(() => [...(refused.value ? [t('checkout.failure.outdated', { amount: total.value })] : []), ...issueNotices(issues.value, t, locale.value)]);

    const forget = () => {
        issues.value = [];
        refused.value = false;
    };
    watch(customerChanges, forget);

    return {
        texts,
        forget,
        heed: (answer) => {
            if (answer?.issues.length) issues.value = answer.issues;
        },
        refuse: () => {
            refused.value = true;
        },
    };
}
