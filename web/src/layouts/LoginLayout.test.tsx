// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { act, render, screen } from "@testing-library/react";

import LoginLayout from "@layouts/LoginLayout";

vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@components/AppBarLoginPortal", () => ({
    default: (props: any) => (
        <div data-testid="app-bar" data-locale={props.localeCurrent}>
            <button data-testid="change-locale" onClick={() => props.onLocaleChange?.("fr")} />
        </div>
    ),
}));

vi.mock("@components/PrivacyPolicyDrawer", () => ({
    default: () => <div data-testid="privacy-policy" />,
}));

vi.mock("@components/TypographyWithTooltip", () => ({
    default: (props: any) => <span data-testid={`typography-${props.variant}`}>{props.value}</span>,
}));

vi.mock("@utils/Configuration", () => ({
    getLogoOverride: vi.fn(() => false),
}));

afterEach(() => {
    vi.restoreAllMocks();
});

it("renders with the Syn logo", async () => {
    await act(async () => {
        render(<LoginLayout />);
    });

    expect(screen.getByAltText("Syn")).toBeInTheDocument();
    expect(screen.getByTestId("app-bar")).toBeInTheDocument();
    expect(screen.getByTestId("privacy-policy")).toBeInTheDocument();
});

it("renders with image logo when override is enabled", async () => {
    const { getLogoOverride } = await import("@utils/Configuration");
    vi.mocked(getLogoOverride).mockReturnValue(true);

    await act(async () => {
        render(<LoginLayout />);
    });

    expect(screen.getByAltText("Logo")).toBeInTheDocument();
    expect(screen.queryByAltText("Syn")).not.toBeInTheDocument();

    vi.mocked(getLogoOverride).mockReturnValue(false);
});

it("renders title and subtitle when provided", async () => {
    await act(async () => {
        render(<LoginLayout title="Test Title" subtitle="Test Subtitle" />);
    });

    expect(screen.getByTestId("typography-h5")).toHaveTextContent("Test Title");
    expect(screen.getByTestId("typography-h6")).toHaveTextContent("Test Subtitle");
});

it("does not render title or subtitle when not provided", async () => {
    await act(async () => {
        render(<LoginLayout />);
    });

    expect(screen.queryByTestId("typography-h5")).not.toBeInTheDocument();
    expect(screen.queryByTestId("typography-h6")).not.toBeInTheDocument();
});

it("renders children", async () => {
    await act(async () => {
        render(
            <LoginLayout>
                <div data-testid="child">Content</div>
            </LoginLayout>,
        );
    });

    expect(screen.getByTestId("child")).toBeInTheDocument();
});

it("sets the document title", async () => {
    document.title = "Sentinel Title";

    await act(async () => {
        render(<LoginLayout />);
    });

    expect(document.title).not.toBe("Sentinel Title");
    expect(document.title).toBe("Login | Syn");
});
