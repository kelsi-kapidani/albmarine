import { Col, Row } from 'antd';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { services } from '../db';

export function Services() {
    const { key, state } = useLocation();
    const sectionId = state?.sectionId;

    useEffect(() => {
        if (typeof sectionId === 'number') {
            document.getElementById('shipping-service-' + sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            window.scrollTo(0, 0);
        }
    }, [key, sectionId]);

    return (
        <main className="albmarine-public-content albmarine-service-list">
            {services.map(service => {
                const imageFirst = service.index % 2 === 1;
                return (
                    <section key={service.index} id={'shipping-service-' + service.index} className="albmarine-service-section">
                        <h2 className="albmarine-public-heading">{service.title}</h2>
                        <Row align="middle" gutter={[24, 16]}>
                            <Col xs={{ span: 24, order: 0 }} sm={{ span: 12, order: imageFirst ? 0 : 1 }}>
                                <img className="albmarine-public-image albmarine-service-image"
                                    src={import.meta.env.BASE_URL + service.image2.replace(/^\.\//, '')} alt={service.title} />
                            </Col>
                            <Col xs={{ span: 24, order: 1 }} sm={{ span: 12, order: imageFirst ? 1 : 0 }}>
                                <p className={imageFirst ? 'albmarine-service-text' : 'albmarine-service-text albmarine-service-text-right'}>
                                    {service.paragraph}
                                </p>
                            </Col>
                        </Row>
                    </section>
                );
            })}
        </main>
    );
}
