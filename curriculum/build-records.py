"""
One-off seed for the curriculum records in curriculum/dp and curriculum/myp.
After seeding, edit the JSON files directly and log each change in CURRICULUM_LOG.md.

Status meanings
  verified          stated in Planfolio's IB planning references (Dec 2026), which cite official IB pages
  provisional       from public IB subject briefs or general knowledge; not yet checked against the current guide
  teacher-supplied  provided by the teacher or school (enhanced MYP framework, custom courses)

Public facts only: course names, topic and theme titles, assessment windows, hours, criterion titles.
No descriptors, strands or guide text are copied.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
CHECKED = '2026-12-05'


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def write(folder, rec):
    path = os.path.join(HERE, folder, f"{rec['id']}.json")
    with open(path, 'w') as f:
        json.dump(rec, f, indent=1, ensure_ascii=False)
        f.write('\n')


def version(label, first_assessment=None, last_assessment=None, first_teaching=None, status='provisional',
            topics=None, topics_status='provisional', aos=None, notes=None, sources=None):
    return {
        'version': label,
        'firstTeaching': first_teaching,
        'firstAssessment': first_assessment,
        'lastAssessment': last_assessment,
        'status': status,
        'topics': topics or [],
        'topicsStatus': topics_status if topics else 'none',
        'assessmentObjectives': aos or [],
        'notes': notes or '',
        'sources': sources or ['D1'],
        'checked': CHECKED,
    }


def dp(course, group, versions, levels=('SL', 'HL'), hours=None, sources=('D1', 'D2'), notes=''):
    rec = {
        'id': 'dp-' + slug(course),
        'programme': 'DP',
        'group': group,
        'course': course,
        'levels': list(levels),
        'hours': hours if hours is not None else {lv: {'SL': 150, 'HL': 240}[lv] for lv in levels if lv in ('SL', 'HL')},
        'hoursStatus': 'verified' if hours is None and levels and levels[0] in ('SL', 'HL') else 'provisional',
        'versions': versions,
        'sources': list(sources),
        'checked': CHECKED,
        'notes': notes,
        'resources': [],  # reserved for a future, licensed resource library
    }
    write('dp', rec)


MATH_TOPICS = ['Number and algebra', 'Functions', 'Geometry and trigonometry', 'Statistics and probability', 'Calculus']
MATH_AOS = ['Knowledge and understanding', 'Problem solving', 'Communication and interpretation', 'Technology', 'Reasoning', 'Inquiry approaches']
G1, G2, G3, G4, G5, G6, CORE = ('Studies in language and literature', 'Language acquisition', 'Individuals and societies',
                                'Sciences', 'Mathematics', 'The arts', 'DP core')


def transition(course, group, first_teaching, first_assessment, notes_new='', levels=('SL', 'HL'), extra_sources=('D5',),
               topics_new=None, topics_old=None, last_old=None, last_old_status='provisional'):
    """A course whose update-hub entry is in the DP reference (verified window for the new guide)."""
    dp(course, group, [
        version(f'Guide assessed before {first_assessment}', last_assessment=last_old, status=last_old_status if last_old else 'provisional',
                topics=topics_old, notes='Outgoing guide. Confirm the last assessment session in your subject guide.' if not last_old else 'Outgoing guide.'),
        version(f'Guide first assessed {first_assessment}', first_teaching=first_teaching, first_assessment=first_assessment,
                status='verified', topics=topics_new, notes=notes_new, sources=list(extra_sources)),
    ], levels=levels, sources=('D1', 'D2') + tuple(extra_sources))


def seed_dp():
    # Group 5: the transition that matters most
    for course, src in (('Mathematics: analysis and approaches', 'D7'), ('Mathematics: applications and interpretation', 'D8')):
        dp(course, G5, [
            version('Guide first assessed May 2021', first_teaching='2019-08', first_assessment='May 2021', last_assessment='November 2028',
                    status='verified', topics=MATH_TOPICS, aos=MATH_AOS,
                    notes='Window: last assessment November 2028 is verified; first assessment May 2021 is from the public brief.',
                    sources=['D6', src]),
            version('Guide first assessed May 2029', first_teaching='2027-08', first_assessment='May 2029', status='verified',
                    notes=('Reduced content, revised examination mark totals and exploration criteria. '
                           + ('The 2029 SL papers have 75 marks rather than 80. ' if 'analysis' in course else '')
                           + 'Topic list: confirm in the new guide.'),
                    sources=['D5', 'D6', src]),
        ], sources=('D2', 'D6', src))

    # Transitions listed in the update hub (DP reference, section 03)
    transition('Environmental systems and societies', G3, '2024-08', 'May 2026', notes_new='Interdisciplinary: counts for group 3 or group 4.')
    transition('Global politics', G3, '2024-08', 'May 2026')
    transition('Sports, exercise and health science', G4, '2024-08', 'May 2026')
    transition('Computer science', G4, '2025-08', 'May 2027', extra_sources=('D5', 'D15'))
    transition('Design technology', G4, '2025-08', 'May 2027')
    transition('Psychology', G3, '2025-08', 'May 2027')
    transition('Visual arts', G6, '2025-08', 'May 2027')
    transition('History', G3, '2026-08', 'May 2028', extra_sources=('D5', 'D14'))
    transition('Dance', G6, '2027-08', 'May 2029')
    transition('Language B', G2, '2027-08', 'May 2029', notes_new='Select the actual language and eligible level.')
    transition('Language ab initio', G2, '2027-08', 'May 2029', levels=('SL',), notes_new='Select the actual language.')
    dp('Religion and society', G3, [
        version('Guide first assessed May 2029', first_teaching='2027-08', first_assessment='May 2029', status='verified',
                notes='Listed in the update hub for first assessment May 2029. Confirm how it relates to world religions in the subject guide.',
                sources=['D5']),
    ], sources=('D5',))

    # Sciences 2023 guides (first assessment 2025 from the public briefs, provisional)
    sci = {
        'Biology': ['Unity and diversity', 'Form and function', 'Interaction and interdependence', 'Continuity and change'],
        'Chemistry': ['Structure 1: models of the particulate nature of matter', 'Structure 2: models of bonding and structure',
                      'Structure 3: classification of matter', 'Reactivity 1: what drives chemical reactions?',
                      'Reactivity 2: how much, how fast and how far?', 'Reactivity 3: what are the mechanisms of chemical change?'],
        'Physics': ['Space, time and motion', 'The particulate nature of matter', 'Wave behaviour', 'Fields', 'Nuclear and quantum physics'],
    }
    for course, topics in sci.items():
        dp(course, G4, [version('Guide first assessed May 2025', first_teaching='2023-08', first_assessment='May 2025', topics=topics,
                                notes='Practical work and the collaborative sciences project: confirm requirements in the guide.', sources=['D13'])],
           sources=('D1', 'D2', 'D13'))

    # Individuals and societies with public unit titles.
    # Group 3 assessment objectives as named in the public subject briefs; provisional until checked in the guide.
    g3_aos = ['AO1 Knowledge and understanding', 'AO2 Application and analysis', 'AO3 Synthesis and evaluation',
              'AO4 Use and application of appropriate skills']
    dp('Economics', G3, [version('Guide first assessed May 2022', first_teaching='2020-08', first_assessment='May 2022',
                                 topics=['Introduction to economics', 'Microeconomics', 'Macroeconomics', 'The global economy'],
                                 aos=g3_aos, sources=['D12'])],
       sources=('D1', 'D2', 'D12'))
    dp('Business management', G3, [version('Guide first assessed May 2024', first_teaching='2022-08', first_assessment='May 2024',
                                           topics=['Introduction to business management', 'Human resource management', 'Finance and accounts',
                                                   'Marketing', 'Operations management'], aos=g3_aos, sources=['D12'])],
       sources=('D1', 'D2', 'D12'))
    for course in ('Digital society', 'Geography', 'Philosophy', 'Social and cultural anthropology'):
        dp(course, G3, [version('Current guide', notes='Confirm the guide edition and topics for your exam session.', sources=['D12'])],
           sources=('D1', 'D2', 'D12'))
    dp('World religions', G3, [version('Current guide', notes='SL only. The update hub lists religion and society for first assessment May 2029; confirm in the guide.', sources=['D12'])],
       levels=('SL',), sources=('D1', 'D2', 'D12'))

    # Group 1, remaining group 2 and arts
    for course, lv in (('Language A: literature', ('SL', 'HL')), ('Language A: language and literature', ('SL', 'HL'))):
        dp(course, G1, [version('Current guide', notes='Confirm the guide edition and prescribed reading list for your exam session.')], levels=lv)
    dp('Literature and performance', G1, [version('Current guide', notes='SL only; interdisciplinary (groups 1 and 6).')], levels=('SL',))
    dp('Classical languages', G2, [version('Current guide', notes='Select Latin or Classical Greek.')])
    for course in ('Film', 'Music', 'Theatre'):
        dp(course, G6, [version('Current guide', notes='Confirm the guide edition for your exam session.')])

    # Core
    dp('Theory of knowledge', CORE, [version('Guide first assessed May 2022', first_teaching='2020-08', first_assessment='May 2022',
                                             topics=['Core theme: knowledge and the knower', 'Optional themes: knowledge and technology, language, politics, religion, indigenous societies',
                                                     'Areas of knowledge: history, the human sciences, the natural sciences, mathematics, the arts'],
                                             notes='Assessment: exhibition and essay on a prescribed title. Coursework: supervision and feedback only.')],
       levels=('Not applicable',), hours={'total': 100}, sources=('D1',))
    dp('Extended essay', CORE, [
        version('Guide assessed before May 2027', notes='Outgoing guide.'),
        version('Guide first assessed May 2027', first_teaching='2025-08', first_assessment='May 2027', status='verified',
                notes='Coursework: supervision and feedback only. Confirm word limit, criteria and supervision rules in the guide.', sources=['D5']),
    ], levels=('Not applicable',), hours={}, sources=('D1', 'D5', 'C1'))
    dp('Creativity, activity, service', CORE, [version('Current guide', topics=['Creativity', 'Activity', 'Service'],
                                                       notes='A completion requirement, not graded. Confirm learning outcomes and evidence rules in the guide.')],
       levels=('Not applicable',), hours={}, sources=('D1',))


def myp(name, group, courses, criteria, criteria_status='verified', levels=('Not applicable',), notes='', sources=('M1', 'M4'), kind='subject'):
    rec = {
        'id': 'myp-' + slug(name),
        'programme': 'MYP',
        'group': group,
        'course': name,
        'courses': courses,
        'kind': kind,
        'levels': list(levels),
        'years': ['MYP 1', 'MYP 2', 'MYP 3', 'MYP 4', 'MYP 5'],
        'hoursPerYear': 50 if kind == 'subject' else None,
        'hoursStatus': 'verified' if kind == 'subject' else 'none',
        'criteria': criteria,
        'criteriaStatus': criteria_status if criteria else 'none',
        'frameworks': [
            {'framework': 'Established MYP framework', 'status': 'verified',
             'notes': 'Default for schools not in the enhanced-planning beta.'},
            {'framework': 'Enhanced framework (school confirmed)', 'status': 'teacher-supplied',
             'notes': 'Beta 2024, full release planned for 2027. Use only when the school confirms adoption; paste its guidance in the brief.'},
        ],
        'notes': notes,
        'sources': list(sources),
        'checked': CHECKED,
        'resources': [],
    }
    write('myp', rec)


def seed_myp():
    myp('Language and literature', 'Language and literature', ['Language and literature'], ['Analysing', 'Organizing', 'Producing text', 'Using language'])
    myp('Language acquisition', 'Language acquisition', ['English acquisition', 'French acquisition', 'Spanish acquisition'],
        ['Listening', 'Reading', 'Speaking', 'Writing'], notes='Phases 1 to 6 are not the same as MYP years.')
    myp('Individuals and societies', 'Individuals and societies', ['Integrated humanities', 'History', 'Geography', 'Economics'],
        ['Knowing and understanding', 'Investigating', 'Communicating', 'Thinking critically'])
    myp('Sciences', 'Sciences', ['Integrated sciences', 'Biology', 'Chemistry', 'Physics'],
        ['Knowing and understanding', 'Inquiring and designing', 'Processing and evaluating', 'Reflecting on the impacts of science'])
    myp('Mathematics', 'Mathematics', ['Mathematics'],
        ['Knowing and understanding', 'Investigating patterns', 'Communicating', 'Applying mathematics in real-life contexts'],
        levels=('Standard', 'Extended'), notes='Standard and extended mathematics in MYP 4 and 5.', sources=('M1', 'M4', 'M11'))
    myp('Arts', 'Arts', ['Visual arts', 'Music', 'Drama', 'Dance', 'Media arts'], ['Investigating', 'Developing', 'Creating/performing', 'Evaluating'])
    myp('Physical and health education', 'Physical and health education', ['Physical and health education'],
        ['Knowing and understanding', 'Planning for performance', 'Applying and performing', 'Reflecting and improving performance'])
    myp('Design', 'Design', ['Digital design', 'Product design'], ['Inquiring and analysing', 'Developing ideas', 'Creating the solution', 'Evaluating'])
    P = 'Projects and interdisciplinary'
    myp('Interdisciplinary unit', P, ['Interdisciplinary unit'], ['Evaluating', 'Synthesizing', 'Reflecting'], criteria_status='provisional',
        notes='At least one collaborative interdisciplinary unit per year, involving at least two subject groups.', kind='interdisciplinary', sources=('M1', 'M4'))
    myp('Personal project', P, ['Personal project'], ['Planning', 'Applying skills', 'Reflecting'], criteria_status='provisional',
        notes='Externally validated in MYP 5. Supervision and feedback only; never write the student\'s work.', kind='project', sources=('M7',))
    myp('Community project', P, ['Community project'], ['Planning', 'Applying skills', 'Reflecting'], criteria_status='provisional',
        notes='MYP 3 or 4, where the school offers it. Supervision and feedback only.', kind='project', sources=('M1',))
    myp('Service as action', P, ['Service as action'], None,
        notes='Not assessed with criteria. Confirm the learning outcomes and school expectations.', kind='service', sources=('M1',))


if __name__ == '__main__':
    for d in ('dp', 'myp'):
        os.makedirs(os.path.join(HERE, d), exist_ok=True)
        for f in os.listdir(os.path.join(HERE, d)):
            if f.endswith('.json'):
                os.unlink(os.path.join(HERE, d, f))  # regenerate cleanly from this seed
    seed_dp()
    seed_myp()
    print('dp', len(os.listdir(os.path.join(HERE, 'dp'))), 'myp', len(os.listdir(os.path.join(HERE, 'myp'))))
