// SPDX-FileCopyrightText: 2026 Authelia
//
// SPDX-License-Identifier: Apache-2.0

import { fireEvent, render, screen } from "@testing-library/react";

import SettingsView from "@views/Settings/SettingsView";

const mockNavigate = vi.fn();

vi.mock("react-i18next", () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@hooks/RouterNavigate", () => ({
    useRouterNavigate: () => mockNavigate,
}));

it("renders the settings overview", () => {
    render(<SettingsView />);
    expect(screen.getByText("User Settings")).toBeInTheDocument();
});

it("links to the security and two-factor sections", () => {
    render(<SettingsView />);

    fireEvent.click(screen.getByText("Security"));
    expect(mockNavigate).toHaveBeenCalledWith("/settings/security");

    fireEvent.click(screen.getByText("Two-Factor Authentication"));
    expect(mockNavigate).toHaveBeenCalledWith("/settings/two-factor-authentication");
});
