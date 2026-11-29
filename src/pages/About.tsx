export function About() {
    return (
        <main className="albmarine-public-content albmarine-about-page">
            <h1 className="albmarine-public-heading">Who Are We</h1>
            <img className="albmarine-public-image albmarine-about-image" src={import.meta.env.BASE_URL + 'about.jpg'}
                alt="" width={1288} height={500} />

            <div className="albmarine-about-details">
                <section aria-labelledby="about-agency">
                    <h2 id="about-agency">First Class Agency</h2>
                    <p>
                        ALBMARINE Ltd provides a full range of services to owners, charterers, and traders operating in all Albanian ports and terminals.
                        We have established and maintain a Quality Management System according to the standards of ISO 9001:2008.
                    </p>
                </section>
                <section aria-labelledby="about-general">
                    <h2 id="about-general">General</h2>
                    <p>
                        As a ship agent and forwarder, we can offer you a wide variety of services at high and reliable professional standards: full agency,
                        husbandry agency, protective agency, assistance on all maritime surveys, crew change (visa arrangement), ship spares handling,
                        spare parts clearance and delivery, cargo supervision and superintendence, stevedoring arrangements, hire of port handling equipment,
                        and holds cleaning and washing.
                    </p>
                    <p>
                        We have a steady and continuous connection with some shipping companies that trust us for their ships.
                        As a service directly related to the accompanying documentation, we guarantee the security of information through reciprocal
                        relationships established on reliability.
                    </p>
                    <p>
                        We are proud that we always offer services designed to meet the individual needs of every client. We believe that this is our main
                        advantage over our competitors. Our customers can be sure they have an experienced partner that will deliver correct advice and good service.
                    </p>
                    <p>
                        Working with us, you get solutions in our ports with local expertise through our Full Agency services.
                        It is all about standards of operations, best pricing, and dedicated people on duty to maximize the utilization of your fleet.
                    </p>
                </section>
            </div>
        </main>
    );
}
