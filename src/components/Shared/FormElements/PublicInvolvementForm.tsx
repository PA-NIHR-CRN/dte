import { useContext, useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Radios } from "nhsuk-react-components";
import { ContentContext } from "../../../context/ContentContext";
import Utils from "../../../Helper/Utils";
import DTERadio from "../UI/DTERadio/DTERadio";
import DTEHeader from "../UI/DTETypography/DTEHeader/DTEHeader";
import DTEContent from "../UI/DTETypography/DTEContent/DTEContent";
import FormNavigationButtons from "./CommonElements/FormNavigationButtons";
import Honeypot from "../Honeypot/Honeypot";
import useMediaQuery from "@material-ui/core/useMediaQuery";
import { useTheme } from "@material-ui/core/styles";
interface Props {
  readonly value: boolean | null;
  readonly onSave: (value: boolean) => void | Promise<void>;
  readonly onCancel?: () => void;
  readonly saveText: string;
}
function PublicInvolvementForm({ value, onSave, onCancel, saveText }: Props) {
  const { content } = useContext(ContentContext);
  const theme = useTheme();
  const headerVariant = useMediaQuery(theme.breakpoints.down("xs")) ? "h2" : "h1";

  let defaultPreference = "";

  if (value === true) {
    defaultPreference = "yes";
  } else if (value === false) {
    defaultPreference = "no";
  }

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: { preference: defaultPreference },
  });
  useEffect(() => {
    if (document.getElementsByClassName("nhsuk-error-message")[0]) Utils.FocusOnError();
  }, [isSubmitting]);
  return (
    <form onSubmit={handleSubmit(({ preference }) => onSave(preference === "yes"))} noValidate>
      <Honeypot />
      <Controller
        control={control}
        name="preference"
        rules={{ required: { value: true, message: content["public-involvement-validation-required"] } }}
        render={({ field: { value: selected, onChange }, fieldState: { error } }) => (
          <DTERadio
            id="receivePublicInvolvementOpportunities"
            name="receivePublicInvolvementOpportunities"
            label={
              <DTEHeader as="h1" $variant={headerVariant} captionKey="public-involvement-question">
                {content["public-involvement-question"]}
              </DTEHeader>
            }
            error={error?.message}
            infoText={content["public-involvement-hint"]}
          >
            <DTEContent aria-hidden="true">{content["public-involvement-hint"]}</DTEContent>
            <Radios.Radio
              value="yes"
              checked={selected === "yes"}
              onChange={() => onChange("yes")}
              disabled={isSubmitting}
            >
              {content["reusable-yes"]}
            </Radios.Radio>
            <Radios.Radio
              value="no"
              checked={selected === "no"}
              onChange={() => onChange("no")}
              disabled={isSubmitting}
            >
              {content["reusable-no"]}
            </Radios.Radio>
          </DTERadio>
        )}
      />
      {content["register2-public-involvement"]}
      <FormNavigationButtons
        nextButtonText={saveText}
        showCancelButton={!!onCancel}
        cancelButtonText={content["reusable-cancel"]}
        onCancel={onCancel}
        disabled={isSubmitting}
      />
    </form>
  );
}
export default PublicInvolvementForm;
