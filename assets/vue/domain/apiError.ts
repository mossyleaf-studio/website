export interface Violation { propertyPath: string; title?: string; message?: string }

export class ApiError extends Error {
    declare readonly status: number;
    declare readonly violations: Violation[];
    declare readonly code: string | null;

    constructor(message: string, status: number, violations: Violation[] = [], code: string | null = null) {
        super(message);
        this.status = status;
        this.violations = violations;
        this.code = code;
    }

    get fieldErrors() {
        return Object.fromEntries(this.violations.map((v) => [v.propertyPath, v.title ?? v.message]));
    }
}
