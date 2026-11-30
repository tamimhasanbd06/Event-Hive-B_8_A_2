
import bcrypt from "bcrypt";

const hashPassword = async (
    plainPassword: string
): Promise<string> => {
    return bcrypt.hash(plainPassword, 10);
};

const compareHash = async (
    plainPassword: string,
    hashedPassword: string
): Promise<boolean> => {
    return bcrypt.compare(
        plainPassword,
        hashedPassword
    );
};

export const passwordHelpers = {
    hashPassword,
    compareHash,
};
