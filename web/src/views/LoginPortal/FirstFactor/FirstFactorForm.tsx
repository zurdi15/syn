// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { Fragment, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BroadcastChannel } from "broadcast-channel";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { Alert, AlertTitle } from "@components/UI/Alert";
import { Button } from "@components/UI/Button";
import { Checkbox } from "@components/UI/Checkbox";
import { FloatingInput } from "@components/UI/FloatingInput";
import { Label } from "@components/UI/Label";
import { PasswordVisibilityToggle } from "@components/UI/PasswordVisibilityToggle";
import { Spinner } from "@components/UI/Spinner";
import { LocalStorageLoginMethods } from "@constants/LocalStorage";
import { ResetPasswordStep1Route } from "@constants/Routes";
import { RedirectionURL, RequestMethod } from "@constants/SearchParams";
import { useNotifications } from "@contexts/NotificationsContext";
import { useFlow } from "@hooks/Flow";
import { useUserCode } from "@hooks/OpenIDConnect";
import { usePasswordVisibility } from "@hooks/PasswordVisibility";
import { useQueryParam } from "@hooks/QueryParam";
import LoginLayout from "@layouts/LoginLayout";
import { IsCapsLockModified } from "@services/CapsLock";
import { getLocalStorage, setLocalStorage } from "@services/LocalStorage";
import { postFirstFactor } from "@services/Password";
import PasskeyForm from "@views/LoginPortal/FirstFactor/PasskeyForm";

export interface Props {
    disabled: boolean;
    passkeyLogin: boolean;
    rememberMe: boolean;
    resetPassword: boolean;
    resetPasswordCustomURL: string;

    onAuthenticationStart: () => void;
    onAuthenticationStop: () => void;
    onAuthenticationSuccess: (_redirectURL: string | undefined) => void;
    onChannelStateChange: () => void;
}

type LoginMethods = "all" | "passkey" | "password";

const readLoginMethods = (passkeyLogin: boolean): LoginMethods => {
    const stored = getLocalStorage(LocalStorageLoginMethods);

    if (!passkeyLogin) {
        return "all";
    }

    return stored === "passkey" || stored === "password" ? stored : "all";
};

const FirstFactorForm = function (props: Props) {
    const { t: translate } = useTranslation();

    const navigate = useNavigate();
    const redirectionURL = useQueryParam(RedirectionURL);
    const requestMethod = useQueryParam(RequestMethod);
    const { flow, id: flowID, subflow } = useFlow();
    const userCode = useUserCode();
    const { createErrorNotification } = useNotifications();
    const { showPassword, toggleProps } = usePasswordVisibility();

    const loginChannel = useMemo(() => new BroadcastChannel<boolean>("login"), []);

    const [rememberMe, setRememberMe] = useState(false);
    const [username, setUsername] = useState("");
    const [usernameError, setUsernameError] = useState(false);
    const [password, setPassword] = useState("");
    const [passwordCapsLock, setPasswordCapsLock] = useState(false);
    const [passwordCapsLockPartial, setPasswordCapsLockPartial] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [loading, setLoading] = useState(false);
    const [methods, setMethods] = useState<LoginMethods>(() => readLoginMethods(props.passkeyLogin));

    const showPasswordForm = methods !== "passkey";
    const showPasskey = props.passkeyLogin && methods !== "password";

    const chooseMethods = (next: LoginMethods) => {
        setMethods(next);
        setLocalStorage(LocalStorageLoginMethods, next);
    };

    const usernameRef = useRef<HTMLInputElement | null>(null);
    const passwordRef = useRef<HTMLInputElement | null>(null);

    const focusUsername = useCallback(() => {
        if (usernameRef.current === null) return;

        usernameRef.current.focus();
    }, [usernameRef]);

    const focusPassword = useCallback(() => {
        if (passwordRef.current === null) return;

        passwordRef.current.focus();
    }, [passwordRef]);

    useEffect(() => {
        const timeout = setTimeout(() => focusUsername(), 10);
        return () => clearTimeout(timeout);
    }, [focusUsername]);

    useEffect(() => {
        const handleMessage = (authenticated: boolean) => {
            if (authenticated) {
                props.onChannelStateChange();
            }
        };

        loginChannel.addEventListener("message", handleMessage);

        return () => {
            loginChannel.removeEventListener("message", handleMessage);
        };
    }, [loginChannel, redirectionURL, props]);

    const disabled = props.disabled;

    const handleRememberMeChange = () => {
        setRememberMe(!rememberMe);
    };

    const handleSignIn = useCallback(async () => {
        if (loading) {
            return;
        }

        if (username === "" || password === "") {
            if (username === "") {
                setUsernameError(true);
            }

            if (password === "") {
                setPasswordError(true);
            }
            return;
        }

        setLoading(true);

        props.onAuthenticationStart();

        try {
            const res = await postFirstFactor(
                username,
                password,
                rememberMe,
                redirectionURL,
                requestMethod,
                flowID,
                flow,
                subflow,
                userCode,
            );

            setLoading(false);

            await loginChannel.postMessage(true);
            props.onAuthenticationSuccess(res ? res.redirect : undefined);
        } catch (err) {
            console.error(err);
            createErrorNotification(translate("Incorrect username or password"));
            setLoading(false);
            props.onAuthenticationStop();
            setPassword("");
            focusPassword();
        }
    }, [
        loading,
        username,
        password,
        props,
        rememberMe,
        redirectionURL,
        requestMethod,
        flowID,
        flow,
        subflow,
        userCode,
        loginChannel,
        createErrorNotification,
        translate,
        focusPassword,
    ]);

    const handleResetPasswordClick = () => {
        if (props.resetPassword) {
            if (props.resetPasswordCustomURL) {
                window.open(props.resetPasswordCustomURL);
            } else {
                navigate(ResetPasswordStep1Route);
            }
        }
    };

    const handleUsernameKeyDown = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") {
                if (!username.length) {
                    setUsernameError(true);
                } else if (username.length && password.length) {
                    handleSignIn().catch(console.error);
                } else {
                    setUsernameError(false);
                    focusPassword();
                }
                event.preventDefault();
            }
        },
        [focusPassword, handleSignIn, password.length, username.length],
    );

    const handlePasswordKeyDown = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") {
                if (!username.length) {
                    focusUsername();
                } else if (!password.length) {
                    focusPassword();
                }
                handleSignIn().catch(console.error);
                event.preventDefault();
            }
        },
        [focusPassword, focusUsername, handleSignIn, password.length, username.length],
    );

    const handlePasswordKeyUp = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (password.length <= 1) {
                setPasswordCapsLock(false);
                setPasswordCapsLockPartial(false);

                if (password.length === 0) {
                    return;
                }
            }

            const modified = IsCapsLockModified(event);

            if (modified === null) return;

            if (modified) {
                setPasswordCapsLock(true);
            } else {
                setPasswordCapsLockPartial(true);
            }
        },
        [password.length],
    );

    const handleRememberMeKeyDown = useCallback(
        (event: KeyboardEvent<HTMLElement>) => {
            if (event.key === "Enter") {
                if (!username.length) {
                    focusUsername();
                } else if (!password.length) {
                    focusPassword();
                }
                handleSignIn().catch(console.error);
            }
        },
        [focusPassword, focusUsername, handleSignIn, password.length, username.length],
    );

    return (
        <LoginLayout id="first-factor-stage" title={translate("Speak, friend, and enter")}>
            <form id={"form-login"} onSubmit={(e) => e.preventDefault()}>
                <div className="grid grid-cols-1 gap-4">
                    {showPasswordForm ? (
                        <Fragment>
                            <div className="w-full">
                                <FloatingInput
                                    ref={usernameRef}
                                    id="username-textfield"
                                    label={translate("Username")}
                                    required
                                    value={username}
                                    error={usernameError}
                                    disabled={disabled}
                                    onChange={(v) => setUsername(v.target.value)}
                                    onFocus={() => setUsernameError(false)}
                                    autoCapitalize="none"
                                    autoComplete="username"
                                    onKeyDown={handleUsernameKeyDown}
                                />
                            </div>
                            <div className="relative w-full">
                                <FloatingInput
                                    ref={passwordRef}
                                    id="password-textfield"
                                    label={translate("Password")}
                                    required
                                    disabled={disabled}
                                    value={password}
                                    error={passwordError}
                                    className="pr-10"
                                    onChange={(v) => setPassword(v.target.value)}
                                    onFocus={() => setPasswordError(false)}
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="current-password"
                                    onKeyDown={handlePasswordKeyDown}
                                    onKeyUp={handlePasswordKeyUp}
                                />
                                <PasswordVisibilityToggle
                                    label={translate("Toggle password visibility")}
                                    showPassword={showPassword}
                                    {...toggleProps}
                                />
                            </div>
                            {passwordCapsLock ? (
                                <div className="w-full px-4">
                                    <Alert variant="warning">
                                        <AlertTitle>{translate("Warning")}</AlertTitle>
                                        {passwordCapsLockPartial
                                            ? translate("The password was partially entered with Caps Lock")
                                            : translate("The password was entered with Caps Lock")}
                                    </Alert>
                                </div>
                            ) : null}
                        </Fragment>
                    ) : null}
                    {props.rememberMe || (props.resetPassword && showPasswordForm) ? (
                        <div className="flex w-full flex-row items-center justify-between gap-2">
                            {props.rememberMe ? (
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="remember-checkbox"
                                        disabled={disabled}
                                        checked={rememberMe}
                                        onCheckedChange={handleRememberMeChange}
                                        onKeyDown={handleRememberMeKeyDown}
                                    />
                                    <Label htmlFor="remember-checkbox" className="text-sm text-muted-foreground">
                                        {translate("Remember me")}
                                    </Label>
                                </div>
                            ) : null}
                            {props.resetPassword && showPasswordForm ? (
                                <button
                                    id="reset-password-button"
                                    type="button"
                                    className="ml-auto cursor-pointer text-sm text-primary underline-offset-4 hover:underline"
                                    onClick={handleResetPasswordClick}
                                >
                                    {translate("Reset password?")}
                                </button>
                            ) : null}
                        </div>
                    ) : null}
                    {showPasswordForm ? (
                        <div className="w-full">
                            <Button
                                id="sign-in-button"
                                type="submit"
                                variant="default"
                                className="w-full"
                                disabled={disabled || loading}
                                onClick={handleSignIn}
                            >
                                {translate("Sign in")}
                                {loading ? <Spinner size={20} className="ml-2 h-5 w-5" /> : null}
                            </Button>
                        </div>
                    ) : null}
                    {showPasskey ? (
                        <PasskeyForm
                            disabled={disabled || loading}
                            rememberMe={rememberMe}
                            prominent={!showPasswordForm}
                            onAuthenticationError={(err) => createErrorNotification(err.message)}
                            onAuthenticationStart={() => {
                                setUsername("");
                                setPassword("");
                                setLoading(true);
                                props.onAuthenticationStart();
                            }}
                            onAuthenticationStop={() => {
                                setLoading(false);
                                props.onAuthenticationStop();
                            }}
                            onAuthenticationSuccess={(url) => {
                                setLoading(false);
                                props.onAuthenticationSuccess(url);
                            }}
                        />
                    ) : null}
                    {props.passkeyLogin ? (
                        <div className="flex w-full flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {methods === "all" ? (
                                <Fragment>
                                    <button
                                        id="login-only-passkey"
                                        type="button"
                                        className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
                                        onClick={() => chooseMethods("passkey")}
                                    >
                                        {translate("Only show the passkey")}
                                    </button>
                                    <button
                                        id="login-only-password"
                                        type="button"
                                        className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
                                        onClick={() => chooseMethods("password")}
                                    >
                                        {translate("Only show the password")}
                                    </button>
                                </Fragment>
                            ) : (
                                <button
                                    id="login-all-methods"
                                    type="button"
                                    className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
                                    onClick={() => chooseMethods("all")}
                                >
                                    {translate("Show all sign-in options")}
                                </button>
                            )}
                        </div>
                    ) : null}
                </div>
            </form>
        </LoginLayout>
    );
};

export default FirstFactorForm;
