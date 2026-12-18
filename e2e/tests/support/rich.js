export const richOf = (scope, name) => scope.locator(`[data-name="${name}"]`);

export const editorOf = (scope, name) => richOf(scope, name).getByRole('textbox');
