// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { Shield, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { SecuritySubRoute, SettingsRoute, SettingsTwoFactorAuthenticationSubRoute } from "@constants/Routes";
import { useRouterNavigate } from "@hooks/RouterNavigate";

const SettingsView = function () {
    const { t: translate } = useTranslation("settings");
    const navigate = useRouterNavigate();

    const sections = [
        { icon: <Shield className="size-5" />, route: SecuritySubRoute, title: "Security" },
        {
            icon: <ShieldCheck className="size-5" />,
            route: SettingsTwoFactorAuthenticationSubRoute,
            title: "Two-Factor Authentication",
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-xl font-semibold">{translate("User Settings")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
                {sections.map((section) => (
                    <button
                        key={section.route}
                        onClick={() => navigate(`${SettingsRoute}${section.route}`)}
                        className="flex items-center gap-3 rounded-xl border bg-card p-4 text-left text-card-foreground shadow-sm transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                            {section.icon}
                        </span>
                        <span className="font-medium">{translate(section.title)}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default SettingsView;
