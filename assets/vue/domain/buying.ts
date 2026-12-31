export const preselectedVariant = <T extends { available: number }>(variants: T[]) => variants.find((variant) => variant.available > 0) ?? null;

export const boundedQuantity = (value: number, available: number) => Math.min(Math.max(1, available), Math.max(1, Math.trunc(value) || 1));

export const PARTS = ['format', 'option'] as const;

type Part = (typeof PARTS)[number];
type Choice = Record<Part, string | null> & { available: number; soldOut?: boolean };

const sharesOtherPart = (variant: Choice, current: Choice | null | undefined, part: Part) => PARTS.every((other) => other === part || variant[other] === current?.[other]);

export const variantAfterChoosing = <T extends Choice>(variants: T[], current: T | null | undefined, part: Part, value: string | null) => {
    const withValue = variants.filter((variant) => variant[part] === value);

    return withValue.find((variant) => sharesOtherPart(variant, current, part)) ?? preselectedVariant(withValue) ?? withValue[0];
};

export const partOptions = <T extends Choice>(variants: T[], current: T | null | undefined, part: Part) =>
    [...new Set(variants.map((variant) => variant[part]))].map((value) => {
        const combination = variants.find((variant) => variant[part] === value && (!current || sharesOtherPart(variant, current, part)));
        const soldOut = combination?.soldOut ? 'soldOut' : null;

        return { value, label: value, mark: combination ? soldOut : 'missing', disabled: false };
    });
