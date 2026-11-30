
export type UserRole = "attendee" | "organizer";

export interface SignupInput {
    name: string;
    email: string;
    password: string;
    role: UserRole;
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    created_at: Date;
    updated_at: Date;
}

export interface UserWithPassword extends User {
    password: string;
}

export interface LoginInput { email: string; password: string; }
