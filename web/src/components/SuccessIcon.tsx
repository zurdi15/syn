// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { Check } from "lucide-react";

/** A soft success-tinted disc with a check, in the same quiet register as the Syn mark. */
const SuccessIcon = function () {
    return (
        <span className="success-icon grid size-17.5 place-items-center rounded-full bg-success/15 ring-1 ring-success/30">
            <Check className="size-9 text-success" strokeWidth={2.5} aria-hidden="true" />
        </span>
    );
};

export default SuccessIcon;
