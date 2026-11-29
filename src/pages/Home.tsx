import { Card, Col, Row } from 'antd'
import { services } from '../db'
import { useNavigate } from 'react-router'
import '../index.css'

const { Meta } = Card;

export function Home () {
    
    const navigate = useNavigate();

    const scrollToService = (sectionId: number) => {
      navigate('/shipping_services', { state: { sectionId } });
    };

    return (
        <div>
        <Row className="image-wrapper">
            <img src='./mainwp.png' style={{width: '100%', height: 'auto'}}/>
            <div className="image-text">Leader in maritime services and trainings in Albania</div>
        </Row>
        <Row justify="center" className="albmarine-home-intro">
            <div className="albmarine-public-content">
                Providing full agency, husbandry and protective agency services in all Albanian ports means you can always have an ALBMARINE ships agent taking care of your interests
            </div>
        </Row>
        <Row justify='center' style={{fontSize:'30px' , backgroundColor:'#fff',color:'#003B6F', width: '100%', marginTop: '20px', marginBottom:'20px', paddingTop:'20px', paddingBottom:'20px', fontWeight:'bold' }}>
        Our Services
        </Row>
        <section className="albmarine-public-content">
        <Row justify="center" gutter={[24, 32]} style={{ marginBottom: 50 }}>
        {services.map(service=>(
             <Col key={service.index} xs={24} sm={12} lg={8}>
             <div onClick={() => scrollToService(service.index)}>
               <Card
                 hoverable
                 style={{
                   width: '100%',
                   borderRadius: '10px',
                   height: '490px',
                   backgroundColor: '#003B6F',
                   border:'none'
                 }}
                 cover={<img
                    src={service.image}
                    alt={service.title}
                    style={{
                      width: '100%',
                      height: '200px',
                      objectFit: 'cover'
                    }}/>
                 }>
                <Meta
                    title={<div style={{ whiteSpace: 'normal', wordWrap: 'break-word', textAlign: 'center' , height: '30px' , color: '#ffffff'}}>{service.title}</div>}
                    description={<div style={{ whiteSpace: 'normal', wordWrap: 'break-word', textAlign: 'center' , minHeight: '200px' , color: '#dcdcdc'}}>{service.description}</div>}
                />
               </Card>
             </div>
           </Col>
        ))}
        </Row>
        </section>
        </div>
    )
}
