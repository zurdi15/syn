// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { Fragment, useId } from "react";

import { OTPField } from "@base-ui/react/otp-field";
import { useTranslation } from "react-i18next";

import SuccessIcon from "@components/SuccessIcon";
import TimerIcon from "@components/TimerIcon";
import { cn } from "@utils/Styles";
import IconWithContext from "@views/LoginPortal/SecondFactor/IconWithContext";

export interface Props {
    passcode: string;
    state: State;

    digits: number;
    period: number;

    onChange: (_passcode: string) => void;
}

export enum State {
    Idle = 1,
    InProgress = 2,
    Success = 3,
    Failure = 4,
    RateLimited = 5,
}

const OTPDial = function (props: Props) {
    const { t: translate } = useTranslation();
    const fieldId = useId();
    const disabled =
        props.state === State.InProgress || props.state === State.Success || props.state === State.RateLimited;

    return (
        <IconWithContext icon={<Icon state={props.state} period={props.period} />}>
            <span
                id="otp-input"
                className={cn(
                    "mt-4 block",
                    "[&_input]:box-border [&_input]:size-11 [&_input]:min-w-0 [&_input]:rounded-md [&_input]:border [&_input]:border-input [&_input]:bg-muted [&_input]:text-center [&_input]:text-lg [&_input]:outline-none [&_input]:transition-colors",
                    "[&_input:focus]:border-primary [&_input:focus]:ring-2 [&_input:focus]:ring-primary/30",
                    "[&_input:disabled]:cursor-not-allowed [&_input:disabled]:opacity-50",
                    props.state === State.Failure && "[&_input]:border-destructive [&_input:focus]:ring-destructive/30",
                )}
            >
                <label htmlFor={fieldId} className="sr-only">
                    {translate("Enter One-Time Password")}
                </label>
                <OTPField.Root
                    className="flex justify-center gap-2"
                    id={fieldId}
                    length={props.digits}
                    value={props.passcode}
                    onValueChange={props.onChange}
                    disabled={disabled}
                    validationType="numeric"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                >
                    {Array.from({ length: props.digits }, (_item, index) => (
                        <OTPField.Input
                            key={index}
                            autoFocus={index === 0}
                            aria-invalid={props.state === State.Failure}
                        />
                    ))}
                </OTPField.Root>
            </span>
        </IconWithContext>
    );
};

interface IconProps {
    readonly state: State;
    readonly period: number;
}

function Icon(props: IconProps) {
    return (
        <Fragment>
            {props.state === State.Success ? (
                <SuccessIcon />
            ) : (
                <TimerIcon
                    backgroundColor="var(--primary)"
                    color="var(--primary-foreground)"
                    width={64}
                    height={64}
                    period={props.period}
                />
            )}
        </Fragment>
    );
}

export default OTPDial;
