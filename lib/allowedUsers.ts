import { verifyPassword } from './auth';

// Define allowed users with their credentials
export interface AllowedUser {
  email: string;
  passwordHash: string;
  name: string;
}

// Predefined list of allowed users with pre-hashed passwords
const ALLOWED_USERS: AllowedUser[] = [
  {
    email: 'prerak@gmail.com',
    passwordHash: '$2b$12$ke.jcKph1.DdgZJMjOyy6uFjuB2iivgff0ZUCbSEjemfTrN3oySw.', // prerak@123
    name: 'Prerak'
  },
  {
    email: 'bhavy@gmail.com',
    passwordHash: '$2b$12$65NAA0R3IruNja00k3aYw.6X/9Tkt3oQr1L9CUObFpMv.PSPoASBW', // bhavy@123
    name: 'Bhavy'
  }
];

// Function to check if a user is allowed to access the system
export async function isAllowedUser(email: string, password: string): Promise<boolean> {
  const user = ALLOWED_USERS.find(u => u.email === email);
  
  if (!user) {
    return false;
  }

  // Verify the provided password against the stored hash
  return await verifyPassword(password, user.passwordHash);
}

// Function to get allowed user by email (without password)
export function getAllowedUserByEmail(email: string): Omit<AllowedUser, 'passwordHash'> | null {
  const user = ALLOWED_USERS.find(u => u.email === email);
  if (user) {
    return {
      email: user.email,
      name: user.name
    };
  }
  return null;
}

// Function to check if email belongs to an allowed user
export function isEmailAllowed(email: string): boolean {
  return ALLOWED_USERS.some(u => u.email === email);
}