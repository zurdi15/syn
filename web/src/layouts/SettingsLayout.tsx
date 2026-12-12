// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { ReactNode, useCallback, useEffect } from "react";

import { LayoutDashboard, Shield, ShieldCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import SynLogo from "@assets/images/syn.svg?no-inline";
import { Button } from "@components/UI/Button";
import {
    IndexRoute,
    SecuritySubRoute,
    SettingsRoute,
    SettingsTwoFactorAuthenticationSubRoute,
} from "@constants/Routes";
import { useRouterNavigate } from "@hooks/RouterNavigate";
import { cn } from "@utils/Styles";

export interface Props {
    children?: ReactNode;
}

/** The settings area: a header with the section tabs, and the section itself below it. */
const SettingsLayout = function (props: Props) {
    const { t: translate } = useTranslation("settings");
    const navigate = useRouterNavigate();

    useEffect(() => {
        document.title = `${translate("Settings")} | Syn`;
    }, [translate]);

    return (
        <div className="min-h-dvh">
            <header className="sticky top-0 z-40 border-b bg-card text-card-foreground">
                <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
                    <img src={SynLogo} alt="" className="size-8" />
                    <h1 className="grow text-base font-semibold">{translate("Settings")}</h1>
                    <Button
                        id="settings-menu-close"
                        variant="ghost"
                        size="icon"
                        aria-label={translate("Close")}
                        onClick={() => navigate(IndexRoute)}
                    >
                        <X className="size-5" />
                    </Button>
                </div>
                <nav aria-label={translate("Settings")} className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-3">
                    {navItems.map((item) => (
                        <TabLink key={item.keyname} {...item} text={translate(item.text)} />
                    ))}
                </nav>
            </header>
            <main className="mx-auto w-full max-w-3xl p-4 sm:p-6">{props.children}</main>
        </div>
    );
};

interface NavItem {
    keyname: string;
    text: string;
    pathname: string;
    icon: ReactNode;
}

const navItems: NavItem[] = [
    { icon: <LayoutDashboard className="size-4" />, keyname: "overview", pathname: SettingsRoute, text: "Overview" },
    {
        icon: <Shield className="size-4" />,
        keyname: "security",
        pathname: `${SettingsRoute}${SecuritySubRoute}`,
        text: "Security",
    },
    {
        icon: <ShieldCheck className="size-4" />,
        keyname: "twofactor",
        pathname: `${SettingsRoute}${SettingsTwoFactorAuthenticationSubRoute}`,
        text: "Two-Factor Authentication",
    },
];

const TabLink = function (props: NavItem) {
    const selected =
        globalThis.location.pathname === props.pathname || globalThis.location.pathname === props.pathname + "/";
    const navigate = useRouterNavigate();

    const handleOnClick = useCallback(() => {
        if (!selected) {
            navigate(props.pathname);
        }
    }, [navigate, props.pathname, selected]);

    return (
        <button
            id={`settings-menu-${props.keyname}`}
            aria-current={selected ? "page" : undefined}
            onClick={handleOnClick}
            className={cn(
                "-mb-px flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground",
                selected && "border-primary font-medium text-foreground",
            )}
        >
            <span className="hidden sm:block">{props.icon}</span>
            <span>{props.text}</span>
        </button>
    );
};

export default SettingsLayout;
