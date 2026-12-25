import { gql } from "@apollo/client";

export const CREATE_FILE_MUTATION = gql`
  mutation CreateFile($class: String, $num: Int, $image: [String], $text: [String], $prob:[Float]) {
    createFile(class: $class, num: $num, image: $image, text: $text, prob: $prob) {
      id
      class
      num
      image
      text
      prob
      user
    }
  }
`;

export const REGISTER_USER_MUTATION= gql`
  mutation RegisterUser($username: String!, $email: String!, $password: String!){
    registerUser(
      username: $username
      email: $email
      password: $password
    ) {
      message
    }
  }
`;

export const LOG_IN_USER = gql`
  mutation LogInUser($username: String!, $password: String!,) {
    logInUser(username: $username, password: $password) {
      token
      message
    }
  }
`;

export const LOG_OUT = gql`
  mutation LogOut {
    logOut
  }
`;
