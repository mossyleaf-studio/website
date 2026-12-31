import { computed, ref, watch, type WatchSource } from 'vue';
import { useI18n } from 'vue-i18n';
import type { QuoteIssue } from '../../domain/salesTypes.ts';
import { issueNotices } from '../../i18n/cartNotices.ts';

export function useCartCorrections(customerChanges: WatchSource[], total: { readonly value: string }) {
    const { t, locale } = useI18n();
    const issues = ref<QuoteIssue[]>([]);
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
        heed: (answer: { issues: QuoteIssue[] } | null | undefined) => {
            if (answer?.issues.length) issues.value = answer.issues;
        },
        refuse: () => {
            refused.value = true;
        },
    };
}
