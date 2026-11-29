import { MailOutlined, PhoneOutlined } from "@ant-design/icons";
import { Col, Row } from "antd";

export function FootNote () {
    
    
    return(
        <Row justify="space-between" align="bottom" style={{
            boxSizing: 'border-box', background: 'var(--albmarine-blue)', color: '#fff', fontWeight: 600, paddingTop: 10, paddingBottom: 20,
        }}>
            <Col style={{paddingLeft:'10px'}}>
                <Row justify='start'>Contacts</Row>
                <Row><PhoneOutlined />+355 682050835</Row>
                <Row justify='space-between'><Col><MailOutlined /> albship@gmail.com</Col></Row>
            </Col>
            <Col style={{paddingRight:'10px'}}>ALBMARINE SHIPPING CO ©2027</Col>
        </Row>
)
}
