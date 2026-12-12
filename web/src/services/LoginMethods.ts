import { LocalStorageLoginMethods } from "@constants/LocalStorage";
import { getLocalStorage, setLocalStorage } from "@services/LocalStorage";

export type LoginMethods = "all" | "passkey" | "password";

/**
 * Which sign-in options this device shows on the login screen. A stored restriction
 * only applies while passkey login is enabled, so it can never hide the only way in.
 */
export const readLoginMethods = (passkeyLogin: boolean): LoginMethods => {
    const stored = getLocalStorage(LocalStorageLoginMethods);

    if (!passkeyLogin) {
        return "all";
    }

    return stored === "passkey" || stored === "password" ? stored : "all";
};

export const writeLoginMethods = (methods: LoginMethods) => {
    setLocalStorage(LocalStorageLoginMethods, methods);
};
