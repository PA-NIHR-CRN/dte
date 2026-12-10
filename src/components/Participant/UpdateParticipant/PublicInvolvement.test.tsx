import { useContext, useState } from "react";
import { Route, useLocation } from "react-router-dom";
import { createServer, Server, Response } from "miragejs";
import { axe } from "jest-axe";
import { fireEvent, render, screen, userEvent, waitFor, within } from "../../../Helper/test-utils";
import { UserContext } from "../../../context/UserContext";
import ContinueRegistration from "../RegistrationProcess/ContinueRegistration/ContinueRegistration";
import PublicInvolvement from "./PublicInvolvement";
import AccountSettings from "./AccountSettings";
import Home from "../../Shared/Home/Home";
import fetchAndTransformContent from "../../../Helper/contenful/fetchAndTransformContent";
jest.mock("../../../Helper/contenful/client", () => ({
  __esModule: true,
  default: {
    getEntries: async ({ locale }: { locale: string }) => ({
      items: [
        {
          fields: {
            key: "public-involvement-question",
            content: locale === "cy" ? "Cwestiwn Cymraeg" : "CMS question",
          },
        },
      ],
      total: 1,
    }),
  },
}));
jest.mock("../../../Helper/contenful/contentHandler", () => ({
  getContent: () => ({
    "public-involvement-question": "CMS public involvement question",
    "public-involvement-hint": "This is optional.",
    "public-involvement-validation-required": "Select yes or no.",
    "register2-public-involvement": jest.requireActual("../../../Helper/contenful/modeller").default({
      nodeType: "document",
      content: [
        {
          nodeType: "embedded-entry-block",
          data: {
            target: {
              sys: { contentType: { sys: { id: "vsAccordion" } } },
              fields: {
                summary: "What are public involvement opportunities?",
                content: {
                  nodeType: "document",
                  content: [
                    {
                      nodeType: "paragraph",
                      content: [{ nodeType: "text", value: "Guidance from Contentful", marks: [] }],
                    },
                  ],
                },
              },
            },
          },
        },
      ],
    }),
    "public-involvement-label": "Public health involvement",
    "reusable-public-involvement-header": "Public involvement opportunities",
    "account-public-involvement-body": "Public involvement description from Contentful",
    "error-codes-default": "Something went wrong. Please try again.",
    "error-codes-default-registration": "We could not complete registration.",
    "reusable-yes": "Yes",
    "reusable-no": "No",
    "reusable-not-provided": "Not provided",
    "reusable-change": "Change",
    "reusable-save": "Save",
    "reusable-cancel": "Cancel",
    "reusable-button-continue": "Continue",
    "reusable-loading": "Loading...",
    "reusable-loading-loading-details": "Loading details...",
    "reusable-loading-updating-details": "Saving...",
    "reusable-loading-registering": "Registering...",
    "reusable-back-link": "Back",
    "reusable-progress-complete": "complete",
    "reusable-home-address": "Home address",
    "reusable-phone-number": "Phone number",
    "reusable-sex-registered-at-birth": "Sex registered at birth",
    "reusable-gender-identity-same-as-sex-registered-at-birth": "Gender identity",
    "reusable-ethnic-group": "Ethnic group",
    "reusable-ethnic-background": "Ethnic background",
    "reusable-long-term-conditions-or-illness": "Long-term conditions",
    "reusable-reduced-ability-to-carry-out-daily-activities": "Reduced ability",
    "reusable-areas-of-research": "Areas of research",
    "register2-check-answers-header": "Check your answers",
    "register2-check-answers-button-complete-reg": "Complete registration",
    "registered-thanks-header": "Thank you for registering",
    "accountsettings-document-title": "Account settings",
    "reusable-account-settings-header": "Account settings",
    "reusable-text-email-address": "Email address",
    "reusable-text-password": "Password",
    "error-summary-title-problem": "There is a problem",
  }),
}));
let server: Server;
let preference: boolean | null;
let failSave: boolean;
let transportFailure: boolean;
let submitted: Record<string, unknown>[];
const existingDemographics = {
  mobileNumber: "01234567890",
  landlineNumber: null,
  address: {
    addressLine1: "1 Test Road",
    addressLine2: null,
    addressLine3: null,
    addressLine4: null,
    town: "Test Town",
    postcode: "TE1 1ST",
  },
  dateOfBirth: "1980-03-01T12:00:00.000Z",
  sexRegisteredAtBirth: "female",
  genderIsSameAsSexRegisteredAtBirth: null,
  ethnicGroup: "mixed",
  ethnicBackground: "British",
  disability: false,
  disabilityDescription: null,
  healthConditionInterests: ["Achalasia"],
};
beforeEach(() => {
  preference = null;
  failSave = false;
  transportFailure = false;
  submitted = [];
  window.scrollTo = jest.fn();
  window.HTMLElement.prototype.scrollIntoView = jest.fn();
  window.nhsapp = {
    tools: { isOpenInNHSApp: jest.fn().mockReturnValue(false) },
    navigation: {
      openBrowserOverlay: jest.fn(),
      goToHomepage: jest.fn(),
      goToPage: jest.fn(),
      HOME_PAGE: 0,
    },
  };
  server = createServer({
    routes() {
      this.get(`${process.env.REACT_APP_BASE_API}/participants/details`, () => ({
        isSuccess: true,
        content: { email: "volunteer@example.com", receivePublicInvolvementOpportunities: preference },
        errors: [],
      }));
      this.get(`${process.env.REACT_APP_BASE_API}/participants/demographics`, () => ({
        isSuccess: true,
        content: { ...existingDemographics, receivePublicInvolvementOpportunities: preference },
        errors: [],
      }));
      this.put(`${process.env.REACT_APP_BASE_API}/participants/demographics`, (_, request) => {
        const body = JSON.parse(request.requestBody);
        submitted.push(body);
        if (transportFailure) return new Response(500, {}, { isSuccess: false, errors: [] });
        if (!failSave) preference = body.receivePublicInvolvementOpportunities;
        return { isSuccess: !failSave, content: null, errors: [] };
      });
      this.post(`${process.env.REACT_APP_BASE_API}/participants/demographics`, (_, request) => {
        submitted.push(JSON.parse(request.requestBody));
        return { isSuccess: !failSave, content: null, errors: [] };
      });
    },
  });
});
afterEach(() => server.shutdown());
function Location() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}
function Registration({ step = 8, answer = null }: { step?: number; answer?: boolean | null }) {
  const context = useContext(UserContext);
  const [activeStep, setActiveStep] = useState(step);
  const [data, setData] = useState({
    ...context.continueRegistrationData,
    receivePublicInvolvementOpportunities: answer,
    addressFormData: {
      ...context.continueRegistrationData.addressFormData,
      address: { ...context.continueRegistrationData.addressFormData.address, addressLine1: "1 Test Road" },
    },
  });
  return (
    <UserContext.Provider
      value={{
        ...context,
        continueRegistrationData: data,
        setContinueRegistrationData: setData,
        continueRegistrationActiveStep: activeStep,
        setContinueRegistrationActiveStep: setActiveStep,
      }}
    >
      <ContinueRegistration />
    </UserContext.Provider>
  );
}
it("loads English and Welsh question copy from Contentful", async () => {
  expect((await fetchAndTransformContent("en-GB", 1000))["public-involvement-question"]).toBe("CMS question");
  expect((await fetchAndTransformContent("cy", 1000))["public-involvement-question"]).toBe("Cwestiwn Cymraeg");
});
it("renders the account-prefixed description as label content on My Account", async () => {
  server.get(`${process.env.REACT_APP_BASE_API}/participants/demographics`, () => ({
    isSuccess: true,
    content: {},
    errors: [],
  }));
  render(<Home />);
  const description = await screen.findByText("Public involvement description from Contentful");
  expect(description.tagName).toBe("P");
  expect(screen.getByRole("link", { name: "Public involvement opportunities" })).toHaveAttribute(
    "href",
    "/Participants/PublicInvolvement"
  );
});
it.each([true, false])("requires an answer during registration and saves %s with demographics", async (value) => {
  render(<Registration />);
  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "CMS public involvement question" })).toBeInTheDocument()
  );
  expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "No" })).not.toBeChecked();
  userEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("Select yes or no.");
  expect(screen.queryByRole("heading", { name: "Check your answers" })).not.toBeInTheDocument();
  expect(submitted).toHaveLength(0);
  expect(screen.getByRole("radio", { name: "Yes" })).toHaveFocus();
  fireEvent.click(screen.getByRole("radio", { name: value ? "Yes" : "No" }));
  userEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { name: "Check your answers" });
  const row = screen.getAllByText("Public health involvement")[0].closest(".govuk-summary-list__row");
  expect(row).toHaveTextContent(value ? "Yes" : "No");
  userEvent.click(screen.getByRole("button", { name: "Complete registration" }));
  await screen.findByRole("heading", { name: "Thank you for registering" });
  expect(submitted).toHaveLength(1);
  expect(submitted[0].receivePublicInvolvementOpportunities).toBe(value);
});
it("returns to the required question if a registration summary has no answer", async () => {
  render(<Registration step={9} />);
  userEvent.click(await screen.findByRole("button", { name: "Complete registration" }));
  await screen.findByRole("heading", { name: "CMS public involvement question" });
  expect(screen.queryByRole("heading", { name: "Thank you for registering" })).not.toBeInTheDocument();
  expect(submitted).toHaveLength(0);
});
it("returns changed registration answers to the summary and saves the updated choice", async () => {
  render(<Registration />);
  await screen.findByRole("radio", { name: "Yes" });
  fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked());
  userEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { name: "Check your answers" });
  userEvent.click(screen.getByRole("button", { name: "Change Public health involvement" }));
  expect(await screen.findByRole("radio", { name: "Yes" })).toBeChecked();
  userEvent.click(screen.getByRole("radio", { name: "No" }));
  userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("heading", { name: "Check your answers" });
  expect(screen.getAllByText("Public health involvement")[0].closest(".govuk-summary-list__row")).toHaveTextContent(
    "No"
  );
  userEvent.click(screen.getByRole("button", { name: "Complete registration" }));
  await screen.findByRole("heading", { name: "Thank you for registering" });
  expect(submitted).toHaveLength(1);
  expect(submitted[0].receivePublicInvolvementOpportunities).toBe(false);
});
it("keeps registration changes out of the summary when cancelled", async () => {
  render(<Registration />);
  await screen.findByRole("radio", { name: "Yes" });
  fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked());
  userEvent.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("heading", { name: "Check your answers" });
  userEvent.click(screen.getByRole("button", { name: "Change Public health involvement" }));
  userEvent.click(await screen.findByRole("radio", { name: "No" }));
  userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await screen.findByRole("heading", { name: "Check your answers" });
  expect(screen.getAllByText("Public health involvement")[0].closest(".govuk-summary-list__row")).toHaveTextContent(
    "Yes"
  );
  expect(submitted).toHaveLength(0);
});
it.each([true, false])("saves account preference %s and displays it on a fresh settings load", async (value) => {
  preference = !value;
  render(
    <>
      <Location />
      <Route exact path="/" component={AccountSettings} />
      <Route path="/Participants/PublicInvolvement" component={PublicInvolvement} />
    </>
  );
  userEvent.click(await screen.findByRole("link", { name: "Change Public health involvement" }));
  expect(await screen.findByRole("radio", { name: !value ? "Yes" : "No" })).toBeChecked();
  userEvent.click(screen.getByRole("radio", { name: value ? "Yes" : "No" }));
  userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByRole("heading", { name: "Account settings" });
  await waitFor(() =>
    expect(screen.getAllByText("Public health involvement")[0].closest(".govuk-summary-list__row")).toHaveTextContent(
      value ? "Yes" : "No"
    )
  );
  expect(submitted).toEqual([
    {
      ...existingDemographics,
      receivePublicInvolvementOpportunities: value,
    },
  ]);
});
it("requires an answer before updating an existing null account preference", async () => {
  render(
    <>
      <Location />
      <PublicInvolvement />
    </>,
    undefined,
    [{ pathname: "/Participants/PublicInvolvement" }]
  );
  expect(await screen.findByRole("radio", { name: "Yes" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "No" })).not.toBeChecked();
  userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Select yes or no.");
  expect(screen.getByTestId("location")).toHaveTextContent("/Participants/PublicInvolvement");
  expect(submitted).toHaveLength(0);
  expect(preference).toBeNull();
  expect(screen.getByRole("radio", { name: "Yes" })).toHaveFocus();
});
it.each([false, true])("does not navigate or claim success after a failed save (transport: %s)", async (transport) => {
  failSave = true;
  transportFailure = transport;
  render(
    <>
      <Location />
      <PublicInvolvement />
    </>,
    undefined,
    [{ pathname: "/Participants/PublicInvolvement" }]
  );
  await screen.findByRole("radio", { name: "Yes" });
  fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked());
  userEvent.click(screen.getByRole("button", { name: "Save" }));
  await screen.findByText("Something went wrong. Please try again.");
  expect(screen.getByTestId("location")).toHaveTextContent("/Participants/PublicInvolvement");
  expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked();
  expect(preference).toBeNull();
});
it.each(["Cancel", "Back"])("leaves account editing using %s without saving", async (action) => {
  render(
    <>
      <Location />
      <PublicInvolvement />
    </>,
    undefined,
    [{ pathname: "/Participants/PublicInvolvement" }]
  );
  await screen.findByRole("radio", { name: "Yes" });
  fireEvent.click(screen.getByRole("radio", { name: "Yes" }));
  const navigation = screen.getByRole(action === "Back" ? "link" : "button", { name: action });
  if (action === "Back") {
    expect(navigation).toHaveAttribute("href", "/");
    const heading = screen.getByRole("heading", { name: "CMS public involvement question" });
    expect(navigation.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
  userEvent.click(navigation);
  expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/);
  expect(submitted).toHaveLength(0);
});
it("shows registration envelope failures without a thank-you confirmation", async () => {
  failSave = true;
  render(<Registration step={9} answer={true} />);
  userEvent.click(await screen.findByRole("button", { name: "Complete registration" }));
  await screen.findByText("We could not complete registration.");
  expect(screen.queryByRole("heading", { name: "Thank you for registering" })).not.toBeInTheDocument();
});
it("uses accessible reusable controls and expandable guidance", async () => {
  const { container } = render(<PublicInvolvement />);
  await screen.findByRole("radio", { name: "Yes" });
  const results = await axe(container);
  expect(results.violations).toEqual([]);
  userEvent.click(screen.getByText("What are public involvement opportunities?"));
  expect(within(container).getByText("Guidance from Contentful")).toBeVisible();
});
