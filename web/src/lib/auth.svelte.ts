import * as api from '#lib/api/auth.js';
import { restoreSession, setSessionLostHandler } from '#lib/api/client.js';
import {
	logoutAllSessions,
	updateNotificationPreferences,
	updatePreferences,
	updateProfile
} from '#lib/api/profile.js';
import { setAccessToken } from '#lib/api/token.js';

type Status = 'loading' | 'signedIn' | 'signedOut';

class AuthStore {
	status = $state<Status>('loading');
	user = $state<api.User | null>(null);

	constructor() {
		setSessionLostHandler(() => this.clear());
	}

	private clear() {
		setAccessToken(null);
		this.user = null;
		this.status = 'signedOut';
	}

	private async load() {
		this.user = await api.getProfile();
		this.status = 'signedIn';
	}

	async restore() {
		try {
			await restoreSession();
			await this.load();
		} catch {
			this.clear();
		}
	}

	async signIn(input: { email: string; password: string }) {
		await api.login(input);
		await this.load();
	}

	async signUp(input: { name: string; email: string; password: string }) {
		await api.register(input);
		await this.load();
	}

	async setHideBalance(hide: boolean) {
		const preferences = await updatePreferences({ hide_balance: hide });
		if (this.user) this.user = { ...this.user, preferences };
	}

	async saveProfile(input: { name?: string; timezone?: string }) {
		this.user = await updateProfile(input);
	}

	async saveNotifications(input: api.User['notification_preferences']) {
		const notification_preferences = await updateNotificationPreferences(input);
		if (this.user) this.user = { ...this.user, notification_preferences };
	}

	async signOutAll() {
		await logoutAllSessions();
		this.clear();
	}

	async signOut() {
		await api.logout().catch(() => {});
		this.clear();
	}
}

export const auth = new AuthStore();
