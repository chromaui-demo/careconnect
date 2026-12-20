import { PatientChartLayout } from '../components/frontdesk/PatientChartLayout';
import { dobWithAge, sexLabel } from '../components/frontdesk/format';

const notRecorded = <span className="cc-summary__empty">Not recorded</span>;

export function PatientChartInfoPage() {
  return (
    <PatientChartLayout section="info">
      {({ patient }) => (
        <section className="cc-visit__details" aria-labelledby="demographics">
          <h2 id="demographics" className="cc-frontdesk__section-title">
            Demographics and contact
          </h2>
          <dl className="cc-dl">
            <div>
              <dt>MRN</dt>
              <dd>{patient.mrn ?? notRecorded}</dd>
            </div>
            <div>
              <dt>Date of birth</dt>
              <dd>{dobWithAge(patient.dateOfBirth)}</dd>
            </div>
            <div>
              <dt>Sex</dt>
              <dd>{sexLabel(patient.gender)}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                {patient.phone ? (
                  <a href={`tel:${patient.phone.replace(/[^\d+]/g, '')}`}>{patient.phone}</a>
                ) : (
                  notRecorded
                )}
              </dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{patient.email ? <a href={`mailto:${patient.email}`}>{patient.email}</a> : notRecorded}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>
                {patient.address ? (
                  <>
                    {patient.address.line}
                    <br />
                    {patient.address.city}, {patient.address.state} {patient.address.zip}
                  </>
                ) : (
                  notRecorded
                )}
              </dd>
            </div>
          </dl>
        </section>
      )}
    </PatientChartLayout>
  );
}
