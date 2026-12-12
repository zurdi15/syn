// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { Fragment, useCallback, useEffect, useState } from "react";

import { useTranslation } from "react-i18next";

import { Button } from "@components/UI/Button";
import { Label } from "@components/UI/Label";
import { RadioGroup, RadioGroupItem } from "@components/UI/RadioGroup";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@components/UI/Tooltip";
import { useNotifications } from "@contexts/NotificationsContext";
import { useConfiguration } from "@hooks/Configuration";
import { useUserInfoGET } from "@hooks/UserInfo";
import { Configuration } from "@models/Configuration";
import { LoginMethods, readLoginMethods, writeLoginMethods } from "@services/LoginMethods";
import { UserSessionElevation, getUserSessionElevation } from "@services/UserSessionElevation";
import { getPasskeyLogin } from "@utils/Configuration";
import IdentityVerificationDialog from "@views/Settings/Common/IdentityVerificationDialog";
import SecondFactorDialog from "@views/Settings/Common/SecondFactorDialog";
import ChangePasswordDialog from "@views/Settings/Security/ChangePasswordDialog";

interface PasswordChangeButtonProps {
    configuration: Configuration | undefined;
    translate: (_key: string) => string;
    handleChangePassword: () => void;
}

const PasswordChangeButton = ({ configuration, handleChangePassword, translate }: PasswordChangeButtonProps) => {
    const buttonContent = (
        <Button
            id="change-password-button"
            variant="default"
            className="w-full sm:w-auto"
            onClick={handleChangePassword}
            disabled={!configuration || configuration.password_change_disabled}
        >
            {translate("Change Password")}
        </Button>
    );

    return !configuration || configuration.password_change_disabled ? (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger render={<span>{buttonContent}</span>} />
                <TooltipContent>{translate("This is disabled by your administrator")}</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    ) : (
        buttonContent
    );
};

const SettingsView = function () {
    const { t: translate } = useTranslation(["settings", "portal"]);
    const { createErrorNotification } = useNotifications();

    const [userInfo, fetchUserInfo, , fetchUserInfoError] = useUserInfoGET();
    const [elevation, setElevation] = useState<UserSessionElevation>();
    const [dialogSFOpening, setDialogSFOpening] = useState(false);
    const [dialogIVOpening, setDialogIVOpening] = useState(false);
    const [dialogPWChangeOpen, setDialogPWChangeOpen] = useState(false);
    const [dialogPWChangeOpening, setDialogPWChangeOpening] = useState(false);
    const [configuration, fetchConfiguration, , fetchConfigurationError] = useConfiguration();
    const passkeyLogin = getPasskeyLogin();
    const [loginMethods, setLoginMethods] = useState<LoginMethods>(() => readLoginMethods(passkeyLogin));

    const handleLoginMethodsChange = (value: string) => {
        const next = value as LoginMethods;

        setLoginMethods(next);
        writeLoginMethods(next);
    };

    const handleResetStateOpening = () => {
        setDialogSFOpening(false);
        setDialogIVOpening(false);
        setDialogPWChangeOpening(false);
    };

    const handleResetState = useCallback(() => {
        handleResetStateOpening();

        setElevation(undefined);
        setDialogPWChangeOpen(false);
    }, []);

    const handleOpenChangePWDialog = useCallback(() => {
        handleResetStateOpening();
        setDialogPWChangeOpen(true);
    }, []);

    const handleSFDialogClosed = (ok: boolean, changed: boolean) => {
        if (!ok) {
            console.warn("Second Factor dialog close callback failed, it was likely cancelled by the user.");

            handleResetState();

            return;
        }

        if (changed) {
            handleElevationRefresh()
                .then((refreshedElevation) => {
                    if (refreshedElevation) {
                        const isElevatedFromRefresh =
                            refreshedElevation.elevated || refreshedElevation.skip_second_factor;
                        if (isElevatedFromRefresh) {
                            setElevation(undefined);
                            if (dialogPWChangeOpening) {
                                handleOpenChangePWDialog();
                            }
                        } else {
                            setDialogIVOpening(true);
                        }
                    }
                })
                .catch((error) => {
                    console.error(error);
                    createErrorNotification(translate("Failed to get session elevation status"));
                });
        } else {
            const isElevated = elevation && (elevation.elevated || elevation.skip_second_factor);
            if (isElevated) {
                setElevation(undefined);
                if (dialogPWChangeOpening) {
                    handleOpenChangePWDialog();
                }
            } else {
                setDialogIVOpening(true);
            }
        }
    };

    const handleSFDialogOpened = () => {
        setDialogSFOpening(false);
    };

    const handleIVDialogClosed = useCallback(
        (ok: boolean) => {
            if (!ok) {
                console.warn(
                    "Identity Verification dialog close callback failed, it was likely cancelled by the user.",
                );

                handleResetState();

                return;
            }

            setElevation(undefined);
            if (dialogPWChangeOpening) {
                handleOpenChangePWDialog();
            }
        },
        [dialogPWChangeOpening, handleOpenChangePWDialog, handleResetState],
    );

    const handleIVDialogOpened = () => {
        setDialogIVOpening(false);
    };

    const handleElevationRefresh = async () => {
        const result = await getUserSessionElevation();
        setElevation(result);
        return result;
    };

    const handleElevation = () => {
        handleElevationRefresh().catch(console.error);

        setDialogSFOpening(true);
    };

    const handleChangePassword = () => {
        setDialogPWChangeOpening(true);

        handleElevation();
    };

    useEffect(() => {
        if (fetchUserInfoError) {
            createErrorNotification(translate("There was an issue retrieving user preferences", { ns: "portal" }));
        }
        if (fetchConfigurationError) {
            createErrorNotification(translate("There was an issue retrieving configuration"));
        }
    }, [fetchUserInfoError, fetchConfigurationError, createErrorNotification, translate]);

    useEffect(() => {
        fetchUserInfo();
        fetchConfiguration();
    }, [fetchUserInfo, fetchConfiguration]);

    return (
        <Fragment>
            <SecondFactorDialog
                info={userInfo}
                elevation={elevation}
                opening={dialogSFOpening}
                handleClosed={handleSFDialogClosed}
                handleOpened={handleSFDialogOpened}
            />
            <IdentityVerificationDialog
                opening={dialogIVOpening}
                elevation={elevation}
                handleClosed={handleIVDialogClosed}
                handleOpened={handleIVDialogOpened}
            />
            <ChangePasswordDialog
                username={userInfo?.display_name || ""}
                open={dialogPWChangeOpen}
                setClosed={() => {
                    handleResetState();
                }}
            />

            <div className="flex flex-col gap-4">
                <h2 className="text-xl font-semibold">{translate("Security")}</h2>
                <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6">
                    <dl className="divide-y">
                        <div className="flex flex-col gap-0.5 py-3 first:pt-0 sm:flex-row sm:items-baseline sm:gap-4">
                            <dt className="text-sm text-muted-foreground sm:w-32 sm:shrink-0">{translate("Name")}</dt>
                            <dd className="font-medium">{userInfo?.display_name || ""}</dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                            <dt className="text-sm text-muted-foreground sm:w-32 sm:shrink-0">{translate("Email")}</dt>
                            <dd className="flex min-w-0 flex-col font-medium">
                                {(userInfo?.emails ?? [""]).map((email: string) => (
                                    <span key={email} className="break-all">
                                        {email}
                                    </span>
                                ))}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-0.5 py-3 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
                            <dt className="text-sm text-muted-foreground sm:w-32 sm:shrink-0">
                                {translate("Password")}
                            </dt>
                            <dd className="font-medium tracking-widest">●●●●●●●●</dd>
                        </div>
                    </dl>
                    <div className="mt-5">
                        <PasswordChangeButton
                            configuration={configuration}
                            translate={translate}
                            handleChangePassword={handleChangePassword}
                        />
                    </div>
                </section>
                {passkeyLogin ? (
                    <section className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6">
                        <h3 className="text-base font-semibold">{translate("Sign-in options")}</h3>
                        <p className="mb-4 mt-1 text-sm text-muted-foreground">
                            {translate("Choose what the login screen shows on this device")}
                        </p>
                        <RadioGroup value={loginMethods} onValueChange={handleLoginMethodsChange}>
                            {(
                                [
                                    ["all", "Show all sign-in options"],
                                    ["passkey", "Only show the passkey"],
                                    ["password", "Only show the password"],
                                ] as const
                            ).map(([value, label]) => (
                                <div key={value} className="flex items-center gap-3">
                                    <RadioGroupItem value={value} id={`login-methods-${value}`} />
                                    <Label htmlFor={`login-methods-${value}`}>
                                        {translate(label, { ns: "portal" })}
                                    </Label>
                                </div>
                            ))}
                        </RadioGroup>
                    </section>
                ) : null}
            </div>
        </Fragment>
    );
};

export default SettingsView;
