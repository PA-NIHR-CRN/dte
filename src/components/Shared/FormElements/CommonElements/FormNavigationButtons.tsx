import { Grid } from "@material-ui/core";
import DTEButton from "../../UI/DTEButton/DTEButton";
import DTELinkButton from "../../UI/DTELinkButton/DTELinkButton";

export interface FormNavigationButtonsProps {
  showCancelButton?: boolean;
  nextButtonText: string;
  cancelButtonText?: string;
  onCancel?: () => void;
  disabled?: boolean;
}

function FormNavigationButtons(props: FormNavigationButtonsProps) {
  const { nextButtonText, showCancelButton, cancelButtonText, onCancel, disabled } = props;

  return (
    <Grid container direction="row" justifyContent="flex-start" alignItems="center" spacing={1}>
      <Grid item>
        <DTEButton disabled={disabled}>{nextButtonText}</DTEButton>
      </Grid>
      {showCancelButton && onCancel && (
        <Grid item>
          <DTELinkButton type="button" padded disabled={disabled} onClick={() => onCancel()}>
            {cancelButtonText}
          </DTELinkButton>
        </Grid>
      )}
    </Grid>
  );
}

export default FormNavigationButtons;
