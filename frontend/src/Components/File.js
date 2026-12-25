import { useEffect } from 'react';
import { useQuery } from "@apollo/client";
import {Typography, Divider, Empty, Card} from 'antd'
import "antd/dist/antd.css";
import { GET_USER_FILE_QUERY, TASK_RENEW_SUBSCRIPTION } from "../graphql";

const {Title} = Typography

const Picture = ({src}) => <img src={src} alt="Saved result" style={{margin: 20}}/>

const Labeled = ({result}) => (
  <Card style={{ width: 270 }}>
    <Picture src={result.image}/>
    <p>{result.text}</p>
    <p>{result.prob}</p>
  </Card>
)

// The saved results of one model. New results appear while the page is open.
const Section = ({title, type, children}) => {
  const {data, subscribeToMore} = useQuery(GET_USER_FILE_QUERY, {
    variables: {class: type},
    fetchPolicy: "network-only",
  });

  useEffect(() => subscribeToMore({
    document: TASK_RENEW_SUBSCRIPTION,
    updateQuery: (prev, { subscriptionData }) => {
      const result = subscriptionData.data?.taskrenew
      if (result?.class !== type) return prev
      return {getUserFile: [...(prev.getUserFile || []), result]}
    },
  }), [subscribeToMore, type]);

  const results = data?.getUserFile || []
  return (
    <>
      <Title level={2} style={{marginTop: 20}}>{title}</Title>
      <Divider/>
      <div>{results.length ? results.map(children) : <Empty/>}</div>
    </>
  )
}

const File = () => {
  const picture = (result, i) => <Picture key={i} src={result.image}/>
  return (
    <div className="site-layout-background" style={{ padding: 40}}>
      <Title>History</Title>
      <Divider/>
      <Title level={4} style={{fontFamily: "monospace", paddingLeft: 40, paddingRight: "20%", textIndent: "2em", lineHeight: 2}}>
        This page shows your saved results of face mesh, hand pose detection, body pose estimation and classification.
      </Title>
      <Section title="Face Mesh" type="mpface">{picture}</Section>
      <Section title="Hand Pose Detection" type="mphand">{picture}</Section>
      <Section title="Body Pose Estimation" type="mpbody">{picture}</Section>
      <Section title="Classification" type="classification">
        {(result, i) => <Labeled key={i} result={result}/>}
      </Section>
    </div>
  );
}

export default File
