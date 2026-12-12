// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { ReactNode, useEffect } from "react";

import { useTranslation } from "react-i18next";

import AppBarLoginPortal from "@components/AppBarLoginPortal";
import PrivacyPolicyDrawer from "@components/PrivacyPolicyDrawer";
import SynCard from "@components/SynCard";
import TypographyWithTooltip from "@components/TypographyWithTooltip";
import { UserInfo } from "@models/UserInfo";

const maxWidthMap: Record<string, string> = {
    lg: "max-w-4xl",
    md: "max-w-2xl",
    sm: "max-w-xl",
    xl: "max-w-6xl",
    xs: "max-w-sm",
};

export interface Props {
    id?: string;
    children?: ReactNode;
    title?: null | string;
    titleTooltip?: null | string;
    subtitle?: null | string;
    subtitleTooltip?: null | string;
    userInfo?: UserInfo;
    maxWidth?: false | string;
}

const LoginLayout = function (props: Props) {
    const { t: translate } = useTranslation();

    useEffect(() => {
        document.title = `${translate("Login")} | Syn`;
    }, [translate]);

    const containerMaxWidth = props.maxWidth === false ? "" : (maxWidthMap[props.maxWidth ?? "xs"] ?? "max-w-xs");

    return (
        <div className="relative">
            <div className="absolute inset-x-0 top-0">
                <AppBarLoginPortal userInfo={props.userInfo} />
            </div>
            <div id={props.id} className="flex min-h-dvh items-center justify-center px-4 py-14 text-center">
                <SynCard className={containerMaxWidth}>
                    {props.title ? (
                        <div className="mt-1 w-full text-muted-foreground [&>*]:text-sm">
                            <TypographyWithTooltip
                                variant="h5"
                                value={props.title}
                                tooltip={props.titleTooltip ?? undefined}
                            />
                        </div>
                    ) : null}
                    {props.subtitle ? (
                        <div className="mt-2 w-full [&>*]:text-base [&>*]:font-semibold">
                            <TypographyWithTooltip
                                variant="h6"
                                value={props.subtitle}
                                tooltip={props.subtitleTooltip ?? undefined}
                            />
                        </div>
                    ) : null}
                    <div className="mt-4">{props.children}</div>
                </SynCard>
                <PrivacyPolicyDrawer />
            </div>
        </div>
    );
};

export default LoginLayout;
