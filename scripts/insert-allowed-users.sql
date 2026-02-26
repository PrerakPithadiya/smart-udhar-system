-- Script to insert allowed users into the Smart Udhaar System
-- Run this script when the MySQL database is accessible

-- Insert Prerak user (hashed password for 'prerak@123')
INSERT INTO User (
    id, 
    name, 
    email, 
    password_hash, 
    avatar, 
    role, 
    business_name, 
    organization_id, 
    credentials_provided, 
    created_at, 
    updated_at, 
    join_date
) VALUES (
    'user_prerak_allowed',
    'Prerak',
    'prerak@gmail.com',
    '$2b$12$ke.jcKph1.DdgZJMjOyy6uFjuB2iivgff0ZUCbSEjemfTrN3oySw.',
    'https://api.dicebear.com/7.x/initials/svg?seed=Prerak',
    'admin',
    'Prerak Business',
    'org_prerak_allowed',
    TRUE,
    NOW(),
    NOW(),
    NOW()
) ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    password_hash = VALUES(password_hash),
    avatar = VALUES(avatar),
    role = VALUES(role),
    business_name = VALUES(business_name),
    credentials_provided = VALUES(credentials_provided);

-- Insert Bhavy user (hashed password for 'bhavy@123')
INSERT INTO User (
    id, 
    name, 
    email, 
    password_hash, 
    avatar, 
    role, 
    business_name, 
    organization_id, 
    credentials_provided, 
    created_at, 
    updated_at, 
    join_date
) VALUES (
    'user_bhavy_allowed',
    'Bhavy',
    'bhavy@gmail.com',
    '$2b$12$65NAA0R3IruNja00k3aYw.6X/9Tkt3oQr1L9CUObFpMv.PSPoASBW',
    'https://api.dicebear.com/7.x/initials/svg?seed=Bhavy',
    'admin',
    'Bhavy Business',
    'org_bhavy_allowed',
    TRUE,
    NOW(),
    NOW(),
    NOW()
) ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    password_hash = VALUES(password_hash),
    avatar = VALUES(avatar),
    role = VALUES(role),
    business_name = VALUES(business_name),
    credentials_provided = VALUES(credentials_provided);

-- Verification query to confirm users were added
SELECT id, name, email, role FROM User 
WHERE email IN ('prerak@gmail.com', 'bhavy@gmail.com');