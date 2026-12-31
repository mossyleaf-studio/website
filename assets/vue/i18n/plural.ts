export const countingZeroAsOne = (choice: number, choicesLength: number) => {
    if (choicesLength === 3) return Math.min(choice, 2);
    return choice <= 1 ? 0 : 1;
};
