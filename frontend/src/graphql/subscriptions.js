import { gql } from "@apollo/client";

export const TASK_RENEW_SUBSCRIPTION = gql`
  subscription TaskRenew($username: String!) {
    taskrenew(username: $username) {
      image
      class
      text
      prob
    }
  }
`;
