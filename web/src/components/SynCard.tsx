// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { ReactNode } from "react";

import SynLogo from "@assets/images/syn.svg?no-inline";
import { getLogoOverride } from "@utils/Configuration";
import { cn } from "@utils/Styles";

export interface Props {
    children?: ReactNode;
    className?: string;
}

/** The card every portal screen is drawn in: the Syn mark and name above the screen's own content. */
const SynCard = function (props: Props) {
    const override = getLogoOverride();

    return (
        <main
            className={cn(
                "mx-auto w-full rounded-xl border bg-card p-6 text-card-foreground shadow-sm",
                props.className,
            )}
        >
            <img
                src={override ? "./static/media/logo.png" : SynLogo}
                alt={override ? "Logo" : "Syn"}
                className="mx-auto size-16"
            />
            <h1 className="mt-4 text-lg font-semibold">Syn</h1>
            <div className="flex flex-col items-stretch">{props.children}</div>
        </main>
    );
};

export default SynCard;
