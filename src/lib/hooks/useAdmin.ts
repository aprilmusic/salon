import { useState, useEffect } from 'react';

export function useAdmin() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        fetch('/api/check-admin')
            .then(res => res.json())
            .then(data => setIsAdmin(Boolean(data.isAdmin)))
            .catch(() => setIsAdmin(false))
            .finally(() => setChecked(true));
    }, []);

    const revokeAdmin = async () => {
        try {
            await fetch('/api/admin/logout', { method: 'POST' });
            setIsAdmin(false);
        } catch (error) {
            console.error('Failed to revoke admin access:', error);
        }
    };

    return { isAdmin, checked, revokeAdmin };
}
