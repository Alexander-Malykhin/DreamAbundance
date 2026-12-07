import bcrypt from 'bcryptjs';

export const PASSWORD_HASH_ROUNDS = 12;

export const hashPassword = (password) => bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
export const comparePassword = (password, hash) => bcrypt.compare(password, hash);
