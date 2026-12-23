export const preselectedVariant = (variants) => variants.find((variant) => variant.available > 0) ?? null;

export const boundedQuantity = (value, available) => Math.min(Math.max(1, available), Math.max(1, Math.trunc(value) || 1));

export const PARTS = ['format', 'option'];

const sharesOtherPart = (variant, current, part) => PARTS.every((other) => other === part || variant[other] === current?.[other]);

export const variantAfterChoosing = (variants, current, part, value) => {
    const withValue = variants.filter((variant) => variant[part] === value);

    return withValue.find((variant) => sharesOtherPart(variant, current, part)) ?? preselectedVariant(withValue) ?? withValue[0];
};

export const partOptions = (variants, current, part) =>
    [...new Set(variants.map((variant) => variant[part]))].map((value) => {
        const combination = variants.find((variant) => variant[part] === value && (!current || sharesOtherPart(variant, current, part)));
        const soldOut = combination?.soldOut ? 'soldOut' : null;

        return { value, label: value, mark: combination ? soldOut : 'missing', disabled: false };
    });
