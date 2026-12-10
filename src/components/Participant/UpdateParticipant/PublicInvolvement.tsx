import { useContext, useState } from "react";
import { useHistory } from "react-router-dom";
import styled from "styled-components";
import DocumentTitle from "react-document-title";
import useAxiosFetch from "../../../hooks/useAxiosFetch";
import Utils from "../../../Helper/Utils";
import { ContentContext } from "../../../context/ContentContext";
import Container from "../../Shared/Container/Container";
import LoadingIndicator from "../../Shared/LoadingIndicator/LoadingIndicator";
import ErrorMessageContainer from "../../Shared/ErrorMessageContainer/ErrorMessageContainer";
import PublicInvolvementForm from "../../Shared/FormElements/PublicInvolvementForm";
import DTEBackLink from "../../Shared/UI/DTEBackLink/DTEBackLink";
const StyledWrapper = styled.div`
  scroll-margin-top: 10em;
`;
function PublicInvolvement() {
  const { content } = useContext(ContentContext);
  const history = useHistory();
  const [failedSave, setFailedSave] = useState(false);
  const [{ response, loading, error }] = useAxiosFetch(
    { url: `${process.env.REACT_APP_BASE_API}/participants/demographics`, method: "GET" },
    { manual: false, useCache: false }
  );
  const [{ response: saveResponse, loading: saving, error: saveError }, savePreference] = useAxiosFetch(
    { url: `${process.env.REACT_APP_BASE_API}/participants/demographics`, method: "PUT" },
    { manual: true, useCache: false }
  );
  const demographics = Utils.ConvertResponseToDTEResponse(response);
  const handleSave = async (value: boolean) => {
    setFailedSave(false);
    try {
      if (!demographics?.content) {
        setFailedSave(true);
        return;
      }
      const { content: current } = demographics;
      const result = await savePreference({
        data: {
          mobileNumber: current.mobileNumber,
          landlineNumber: current.landlineNumber,
          address: {
            addressLine1: current.address.addressLine1,
            addressLine2: current.address.addressLine2,
            addressLine3: current.address.addressLine3,
            addressLine4: current.address.addressLine4,
            town: current.address.town,
            postcode: current.address.postcode,
          },
          dateOfBirth: current.dateOfBirth,
          sexRegisteredAtBirth: current.sexRegisteredAtBirth,
          genderIsSameAsSexRegisteredAtBirth: current.genderIsSameAsSexRegisteredAtBirth,
          ethnicGroup: current.ethnicGroup,
          ethnicBackground: current.ethnicBackground,
          disability: current.disability,
          disabilityDescription: current.disabilityDescription,
          healthConditionInterests: current.healthConditionInterests,
          receivePublicInvolvementOpportunities: value,
        },
      });
      if (Utils.ConvertResponseToDTEResponse(result)?.isSuccess) {
        history.push("/");
      } else {
        setFailedSave(true);
      }
    } catch (requestError) {
      console.error(requestError);
      setFailedSave(true);
    }
  };
  return (
    <DocumentTitle title={content["public-involvement-question"]}>
      <StyledWrapper role="main" id="main">
        {loading && <LoadingIndicator text={content["reusable-loading-loading-details"]} />}
        {saving && <LoadingIndicator text={content["reusable-loading-updating-details"]} />}
        <Container>
          <DTEBackLink href="/" linkText={content["reusable-back-link"]} />
          {(error || (response && !demographics?.isSuccess)) && (
            <ErrorMessageContainer
              axiosErrors={[error]}
              DTEAxiosErrors={[demographics?.errors]}
              simpleErrors={[{ detail: content["error-codes-default"] }]}
            />
          )}
          {failedSave && (
            <ErrorMessageContainer
              axiosErrors={[saveError]}
              DTEAxiosErrors={[Utils.ConvertResponseToDTEResponse(saveResponse)?.errors]}
              simpleErrors={[{ detail: content["error-codes-default"] }]}
            />
          )}
          {!loading && demographics?.isSuccess && demographics.content && (
            <PublicInvolvementForm
              value={
                typeof demographics.content.receivePublicInvolvementOpportunities === "boolean"
                  ? demographics.content.receivePublicInvolvementOpportunities
                  : null
              }
              onSave={handleSave}
              saveText={content["reusable-save"]}
              onCancel={() => history.push("/")}
            />
          )}
        </Container>
      </StyledWrapper>
    </DocumentTitle>
  );
}
export default PublicInvolvement;
