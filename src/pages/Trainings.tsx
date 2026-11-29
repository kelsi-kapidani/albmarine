import { Col, Collapse, Row, type CollapseProps } from 'antd';
import { trainings } from '../db';

export function Trainings() {
    const items: CollapseProps['items'] = trainings.map(training => ({
        key: training.title,
        label: <div className="albmarine-training-title">{training.title}</div>,
        children: <p className="albmarine-training-description">{training.description}</p>,
    }));

    return (
        <main className="albmarine-public-content albmarine-training-page">
            <section>
                <h1 className="albmarine-public-heading">Skipper Training Course</h1>
                <Row align="middle" gutter={[24, 16]}>
                    <Col xs={24} sm={12}>
                        <img className="albmarine-public-image albmarine-training-image" src={import.meta.env.BASE_URL + 'stc.jpg'} alt="Skipper training" />
                    </Col>
                    <Col xs={24} sm={12}>
                        <p className="albmarine-training-description">
                            The goal of the skipper training is to enable the participants with an intensive practical revision of knowledge acquired formerly and so every
                            further self reliant sailing trip will take place organized, professional and without any worries. Theoretic courses and practical training will be
                            carried out by sailing with professionals, a top class sailer and an educational theorist. Each participant will do exercises for all sailing positions
                            and tasks on the sailing boat also as a helmsman where the tasks and positions will be exchanged systematically. The acquired knowledge will surely be worth
                            a mint and will contribute to faster and safer shipping.
                        </p>
                    </Col>
                </Row>
            </section>
            <section className="albmarine-training-courses">
                <h2 className="albmarine-public-heading">STCW Training</h2>
                <Collapse accordion expandIcon={() => null} items={items} style={{ background: 'var(--albmarine-blue)' }} />
            </section>
        </main>
    );
}
