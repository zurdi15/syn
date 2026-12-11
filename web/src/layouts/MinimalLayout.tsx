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

export interface Props {
    id?: string;
    children?: ReactNode;
    title?: null | string;
    userInfo?: UserInfo;
}

const MinimalLayout = function (props: Props) {
    const { t: translate } = useTranslation();

    useEffect(() => {
        document.title = `${translate("Login")} | Syn`;
    }, [translate]);

    return (
        <div className="relative">
            <div className="absolute inset-x-0 top-0">
                <AppBarLoginPortal userInfo={props.userInfo} />
            </div>
            <div id={props.id} className="flex min-h-dvh items-center justify-center px-4 py-14 text-center">
                <SynCard className="max-w-sm">
                    {props.title ? (
                        <div className="mt-1 w-full text-muted-foreground [&>*]:text-sm">
                            <TypographyWithTooltip variant="h5" value={props.title} />
                        </div>
                    ) : null}
                    <div className="mt-4">{props.children}</div>
                </SynCard>
                <PrivacyPolicyDrawer />
            </div>
        </div>
    );
};

export default MinimalLayout;
