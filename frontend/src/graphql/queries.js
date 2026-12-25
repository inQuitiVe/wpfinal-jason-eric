import { gql } from "@apollo/client";


export const GET_USER_FILE_QUERY = gql`
  query GetUserFile($class: String!) {
    getUserFile(class: $class) {
      image
      text
      prob
    }
  }
`;

