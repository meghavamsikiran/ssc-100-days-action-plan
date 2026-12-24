import React, { useEffect, useRef } from "react";

export default function App() {
  const bootedRef = useRef(false);

  useEffect(() => {
    if (bootedRef.current || window.__sscLegacyBooted) return;
    bootedRef.current = true;
    window.__sscLegacyBooted = true;
    const script = document.createElement("script");
    script.src = "/legacy-app.js";
    script.async = false;
    script.onerror = () => {
      window.__sscLegacyBooted = false;
      const info = document.getElementById("headerSchoolInfo");
      if (info) info.textContent = "Failed to load app engine. Please refresh the page.";
    };
    document.body.appendChild(script);
  }, []);

  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-badge" aria-hidden="true">100</div>
            <div>
              <h1>100 Days Action Plan — 10th Class</h1>
              <p id="headerSchoolInfo">Loading school details...</p>
            </div>
          </div>
          <div className="header-actions">
            <div className="header-year-wrap">
              <label htmlFor="headerYearSelect" className="sr-only">Academic Year</label>
              <select id="headerYearSelect" className="scope-select header-year-select" aria-label="Active Academic Year"></select>
            </div>
            <button className="btn btn-primary" id="btnDownloadExcel">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Download Excel</span>
            </button>
          </div>
        </div>

        <div className="nav-tabs-wrap">
          <nav className="nav-tabs" role="tablist" aria-label="Main sections">
            <button className="tab-btn active" id="tabbtn-entry" data-tab="entry" role="tab" aria-selected="true" aria-controls="tab-entry">Marks Entry</button>
            <button className="tab-btn" id="tabbtn-grades" data-tab="grades" role="tab" aria-selected="false" aria-controls="tab-grades">Student Grades</button>
            <button className="tab-btn" id="tabbtn-sheet1" data-tab="sheet1" role="tab" aria-selected="false" aria-controls="tab-sheet1">Sheet 1: Daily Log</button>
            <button className="tab-btn" id="tabbtn-sheet2" data-tab="sheet2" role="tab" aria-selected="false" aria-controls="tab-sheet2">Sheet 2: Subject Analysis</button>
            <button className="tab-btn" id="tabbtn-settings" data-tab="settings" role="tab" aria-selected="false" aria-controls="tab-settings">Settings &amp; Sync</button>
          </nav>
        </div>
      </header>

      <main className="container">
        <section id="tab-entry" className="tab-panel active" role="tabpanel" aria-labelledby="tabbtn-entry">
          <div className="panel-card controls-card controls-card-4">
            <div className="control-group">
              <label htmlFor="subjectSelect">Subject</label>
              <select id="subjectSelect"></select>
            </div>
            <div className="control-group">
              <label htmlFor="entrySectionFilter">Section</label>
              <select id="entrySectionFilter"></select>
            </div>
            <div className="control-group">
              <label htmlFor="stDateInputTrigger">Date of Test</label>
              <div className="date-field is-empty">
                <input type="date" id="stDateInput" min="2000-01-01" max="2100-12-31" tabIndex={-1} aria-hidden="true" />
                <span className="date-placeholder" aria-hidden="true">Select date</span>
              </div>
              <span className="field-error hidden" id="stDateError"></span>
            </div>
            <div className="control-group st-summary-chip">
              <span className="chip-label">Slip Test Progress</span>
              <span className="chip-value" id="stProgressText">ST-1 of 9</span>
            </div>
          </div>

          <div className="st-pills" id="stPills" role="group" aria-label="Select Slip Test"></div>
          <div className="stats-grid" id="entryStatsGrid"></div>

          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2 id="entryTableTitle">TELUGU — ST-1 <span id="entryModeBadge" className="badge badge-empty"></span></h2>
                <p className="muted" id="entryTableSubtitle">Max Marks: 20 · Enter whole marks (0–20) or tap <strong>AB</strong> for absent. Blank = Pending. Click <strong>Save</strong> to apply changes.</p>
              </div>
              <div className="card-header-actions" id="entryActionsBar">
                <button className="btn btn-sm btn-primary hidden" id="btnEditTest">Edit</button>
                <button className="btn btn-sm btn-secondary hidden" id="btnCancelTest">Cancel</button>
                <button className="btn btn-sm btn-primary hidden" id="btnSaveTest">Save</button>
                <button className="btn btn-sm btn-danger-ghost" id="btnClearTest">Clear ST</button>
              </div>
            </div>

            <div id="entryValidationBanner" className="inline-alert inline-alert-error hidden" role="alert"></div>

            <div className="search-bar-row">
              <div className="search-input-wrap">
                <input type="text" id="entryStudentSearch" placeholder="Search student name..." aria-label="Search students in Marks Entry" autoComplete="off" />
                <button type="button" className="search-clear-btn hidden" id="btnClearEntrySearch" aria-label="Clear search">&times;</button>
              </div>
              <span className="muted" id="entrySearchCount"></span>
            </div>

            <div className="table-wrap">
              <table className="entry-table">
                <thead>
                  <tr>
                    <th className="col-sno">S.No</th>
                    <th className="col-name">Name of Student</th>
                    <th className="col-marks" id="entryMarksHeader">Marks (0–20) / AB</th>
                    <th className="col-pct">%</th>
                    <th className="col-cat">Test Category</th>
                    <th className="col-grade">Overall Grade</th>
                  </tr>
                </thead>
                <tbody id="entryTableBody"></tbody>
              </table>
            </div>

            <div className="bottom-actions-bar" id="entryBottomActionsBar">
              <span className="muted" id="entryBottomStatus"></span>
              <div className="card-header-actions">
                <button className="btn btn-sm btn-primary hidden" id="btnEditTestBottom">Edit</button>
                <button className="btn btn-sm btn-secondary hidden" id="btnCancelTestBottom">Cancel</button>
                <button className="btn btn-sm btn-primary hidden" id="btnSaveTestBottom">Save</button>
              </div>
            </div>
          </div>
        </section>

        <section id="tab-grades" className="tab-panel" role="tabpanel" aria-labelledby="tabbtn-grades">
          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Class X Student Categorisation &amp; Grades</h2>
                <p className="muted" id="gradesSubtitle">Calculated from each student's lowest subject percentage across conducted slip tests.</p>
              </div>
              <div className="card-header-actions">
                <select id="gradeSectionFilter" className="scope-select" aria-label="Filter grades by Section"></select>
                <select id="gradeSubjectFilter" className="scope-select" aria-label="Filter grades by Subject"></select>
                <select id="gradeScopeFilter" className="scope-select" aria-label="Filter grades by Slip Test">
                  <option value="all">Overall (All STs)</option>
                </select>
                <button className="btn btn-sm btn-secondary" id="btnToggleCriteria" aria-expanded="false" aria-controls="criteriaBox">Show Grade Rules</button>
              </div>
            </div>

            <div id="gradesScopeBanner" className="inline-alert inline-alert-info hidden" role="status" aria-live="polite"></div>

            <div id="criteriaBox" className="criteria-box hidden">
              <table className="criteria-table">
                <thead>
                  <tr><th>Category</th><th>Grade</th><th>Criteria (Failed Subject Count / Lowest Subject %)</th></tr>
                </thead>
                <tbody>
                  <tr><td><strong>Shining Stars</strong></td><td><span className="badge badge-a">A</span></td><td>All subjects above 80%</td></tr>
                  <tr><td rowSpan="2"><strong>Rising Stars</strong></td><td><span className="badge badge-b">B</span></td><td>All subjects 60% or above, with one or more subjects 80% or below</td></tr>
                  <tr><td><span className="badge badge-c">C</span></td><td>All subjects above 45%, with one or more subjects below 60%</td></tr>
                  <tr><td rowSpan="5"><strong>Blooming Stars</strong></td><td><span className="badge badge-d">D-1</span></td><td>Failed (&lt;35%) in <strong>one</strong> subject</td></tr>
                  <tr><td><span className="badge badge-d">D-2</span></td><td>Failed (&lt;35%) in <strong>two</strong> subjects</td></tr>
                  <tr><td><span className="badge badge-d">D-3</span></td><td>Failed (&lt;35%) in <strong>three</strong> subjects</td></tr>
                  <tr><td><span className="badge badge-d">D-4</span></td><td>Failed (&lt;35%) in <strong>four or more</strong> subjects</td></tr>
                  <tr><td><span className="badge badge-d5">D-5</span></td><td>Passed in every subject (35% or above), with one or more subjects from 35% to 45%</td></tr>
                </tbody>
              </table>
              <p className="muted" style={{ marginTop: 8 }}>Note: <strong>AB</strong> (absent) and pending entries are excluded from percentage calculation. When a subject is not planned for a selected ST (e.g., BIO ST-6 to ST-9), it displays <strong>N/A</strong>.</p>
            </div>

            <div className="stats-grid" id="gradeStatsGrid"></div>

            <div className="search-bar-row">
              <div className="search-input-wrap">
                <input type="text" id="gradeStudentSearch" placeholder="Search student name..." aria-label="Search students in Student Grades" autoComplete="off" />
                <button type="button" className="search-clear-btn hidden" id="btnClearGradeSearch" aria-label="Clear search">&times;</button>
              </div>
              <span className="muted" id="gradeSearchCount"></span>
            </div>

            <div className="table-wrap">
              <table className="data-table grades-table">
                <thead id="gradesTableHead"></thead>
                <tbody id="gradesTableBody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="tab-sheet1" className="tab-panel" role="tabpanel" aria-labelledby="tabbtn-sheet1">
          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Sheet 1: Daily Slip Test Log</h2>
                <p className="muted">Student names are excluded. Tests with 0 completed students (all AB) are shown as logs but excluded from averages.</p>
              </div>
              <div className="card-header-actions">
                <select id="sheet1SectionFilter" className="scope-select" aria-label="Filter Sheet 1 by Section"></select>
              </div>
            </div>
            <div className="excel-banner">
              <span><strong>Year:</strong> <span data-school="year"></span></span>
              <span><strong>Section:</strong> <span data-school="section"></span></span>
              <span><strong>School:</strong> <span data-school="name"></span></span>
              <span><strong>UDISE:</strong> <span data-school="udise"></span></span>
              <span><strong>Strength:</strong> <span data-school="strength"></span></span>
            </div>
            <div className="table-wrap">
              <table className="excel-table sheet1-table">
                <thead>
                  <tr>
                    <th>Slip Test<br />(ST)</th>
                    <th>Date of Test</th>
                    <th>Subject</th>
                    <th>Total<br />Students</th>
                    <th>Completed<br />Students</th>
                    <th>Pending<br />Students</th>
                    <th>Absent</th>
                    <th id="s1ColBlooming">Blooming Stars<br />(0–9 Marks)</th>
                    <th id="s1ColRising">Rising Stars<br />(10–16 Marks)</th>
                    <th id="s1ColShining">Shining Stars<br />(17–20 Marks)</th>
                  </tr>
                </thead>
                <tbody id="sheet1Body"></tbody>
                <tfoot id="sheet1Foot"></tfoot>
              </table>
            </div>
            <p className="muted" id="sheet1HighlightKey" style={{ marginTop: 8 }}></p>
          </div>
        </section>

        <section id="tab-sheet2" className="tab-panel" role="tabpanel" aria-labelledby="tabbtn-sheet2">
          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Sheet 2: Subject-Wise Analysis</h2>
                <p className="muted">Auto-calculated averages from Sheet 1 (tests with at least 1 completed student). Exported with live Excel formulas (COUNTIFS / AVERAGEIFS).</p>
              </div>
              <div className="card-header-actions">
                <select id="sheet2SectionFilter" className="scope-select" aria-label="Filter Sheet 2 by Section"></select>
              </div>
            </div>
            <div className="excel-banner">
              <span><strong>Year:</strong> <span data-school="year"></span></span>
              <span><strong>Section:</strong> <span data-school="section"></span></span>
              <span><strong>School:</strong> <span data-school="name"></span></span>
              <span><strong>UDISE:</strong> <span data-school="udise"></span></span>
              <span><strong>Strength:</strong> <span data-school="strength"></span></span>
            </div>
            <div className="table-wrap">
              <table className="excel-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Tests<br />Conducted</th>
                    <th>Max<br />Planned</th>
                    <th className="left">Subject</th>
                    <th>Avg Total<br />Students</th>
                    <th>Avg<br />Completed</th>
                    <th>Avg<br />Pending</th>
                    <th>Avg<br />Absent</th>
                    <th id="s2ColBlooming">Avg Blooming<br />Stars (0–9)</th>
                    <th id="s2ColRising">Avg Rising<br />Stars (10–16)</th>
                    <th id="s2ColShining">Avg Shining<br />Stars (17–20)</th>
                  </tr>
                </thead>
                <tbody id="sheet2Body"></tbody>
                <tfoot id="sheet2Foot"></tfoot>
              </table>
            </div>
            <div className="notes-box">
              <h3><label htmlFor="schoolNotesInput">Key Highlights &amp; Action Focus</label></h3>
              <textarea id="schoolNotesInput" rows="4" aria-label="Key Highlights and Action Focus notes" placeholder="• Strongest Subject: &#10;• Subject Needing Immediate Focus (High Blooming Stars): &#10;• Action Plan for Next Slip Test: "></textarea>
            </div>
          </div>
        </section>

        <section id="tab-settings" className="tab-panel" role="tabpanel" aria-labelledby="tabbtn-settings">
          <div className="panel-card">
            <div className="card-header" style={{ marginBottom: 6 }}>
              <div>
                <h2>Cloud Backup Status</h2>
                <p className="muted">Everything you save (marks, students, sections, schools, holidays, years &amp; notes) is backed up automatically to Google Sheets.</p>
              </div>
              <div className="card-header-actions">
                <span className="badge badge-empty" id="cloudSyncBadge">Not Connected</span>
                <button type="button" className="btn btn-sm btn-secondary" id="btnCloudPull">Refresh Data</button>
              </div>
            </div>
            <div id="cloudSyncStatus" className="inline-alert inline-alert-info" role="status" aria-live="polite">
              Checking cloud backup status...
            </div>
            <details style={{ marginTop: 8 }}>
              <summary className="muted" style={{ cursor: "pointer", fontWeight: 600 }}>Advanced Sync Settings (Admin only)</summary>
              <div className="form-stack" style={{ marginTop: 10 }}>
                <label>Google Apps Script Web App URL
                  <input type="text" id="cloudSyncUrlInput" placeholder="https://script.google.com/macros/s/.../exec" autoComplete="off" />
                </label>
                <div className="btn-row">
                  <button type="button" className="btn btn-sm btn-primary" id="btnCloudSaveUrl">Save &amp; Connect</button>
                  <button type="button" className="btn btn-sm btn-secondary" id="btnCloudPush">Push to Sheet</button>
                  <button type="button" className="btn btn-sm btn-danger-ghost" id="btnCloudDisconnect">Disconnect</button>
                </div>
              </div>
            </details>
          </div>

          <div className="panel-card">
            <h2>School &amp; Academic Year</h2>
            <p className="muted">Switch years anytime without losing past records. Appears at the top of both Excel sheets.</p>
            <div className="form-stack">
              <div className="field-group">
                <span className="field-label">Active Academic Year</span>
                <div className="btn-row" style={{ width: "100%" }}>
                  <select id="yearSwitcher" aria-label="Active Academic Year" style={{ flex: 1, minWidth: 110 }}></select>
                  <button type="button" className="btn btn-sm btn-secondary" id="btnRenameYear" title="Rename active academic year">Rename</button>
                  <button type="button" className="btn btn-sm btn-danger-ghost" id="btnDeleteYear" title="Delete active academic year">Delete</button>
                  <button type="button" className="btn btn-sm btn-primary" id="btnNewYear">+ New Year</button>
                </div>
              </div>
              <div className="field-group">
                <span className="field-label">Saved School Profile (Switch if transferred)</span>
                <div className="btn-row" style={{ width: "100%" }}>
                  <select id="schoolProfileSelect" aria-label="Saved School Profile" style={{ flex: 1, minWidth: 130 }}></select>
                  <button type="button" className="btn btn-sm btn-secondary" id="btnAddSchool">+ Add School</button>
                  <button type="button" className="btn btn-sm btn-danger-ghost" id="btnDeleteSchool">Delete</button>
                </div>
              </div>
              <label>School Name <input type="text" id="settingSchoolName" maxLength="100" /></label>
              <label>UDISE Number <input type="text" id="settingUdise" maxLength="11" inputMode="numeric" placeholder="11-digit UDISE code" /></label>
              <div className="two-col-tight">
                <label>Max Marks per ST <input type="number" id="settingMaxMarks" min="5" max="100" step="1" /></label>
                <label>Total Strength (auto) <input type="number" id="settingStrength" readOnly /></label>
              </div>
              <button className="btn btn-primary" id="btnSaveSchool">Save Settings</button>
            </div>
          </div>

          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Subjects &amp; Slip Test Limits (<span id="subjectCount">0</span> Subjects · <span id="totalPlannedST">0</span> Total STs)</h2>
                <p className="muted">Increase or decrease max Slip Tests per subject anytime, or add new subjects for future academic years.</p>
              </div>
              <div className="btn-row">
                <input type="text" id="newSubjectName" placeholder="Subject (e.g. Sanskrit)" aria-label="New subject name" className="inline-input" maxLength="40" />
                <input type="text" id="newSubjectShort" placeholder="Code (e.g. SAN)" aria-label="New subject short code" className="short-input" maxLength="5" />
                <input type="number" id="newSubjectMaxST" placeholder="STs (e.g. 6)" min="1" max="25" step="1" className="short-input" aria-label="Max Slip Tests" />
                <button className="btn btn-sm btn-primary" id="btnAddSubject">Add Subject</button>
              </div>
            </div>
            <div className="table-wrap">
              <table className="config-table">
                <thead>
                  <tr>
                    <th className="left">Subject Name</th>
                    <th>Code</th>
                    <th>Max Slip Tests</th>
                    <th>Conducted</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody id="subjectsConfigBody"></tbody>
              </table>
            </div>
          </div>

          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Holiday Calendar (<span id="holidayCount">0</span> Days)</h2>
                <p className="muted">Shown in Sheet 1: Daily Log for the active academic year. Add festivals or auto-generate weekends for any new year.</p>
              </div>
              <div className="btn-row">
                <div className="date-field date-field-compact is-empty">
                  <input type="date" id="newHolidayDate" className="compact-date-input" aria-label="Holiday date" min="2000-01-01" max="2100-12-31" tabIndex={-1} aria-hidden="true" />
                  <span className="date-placeholder" aria-hidden="true">Select date</span>
                </div>
                <input type="text" id="newHolidayLabel" placeholder="Holiday name..." aria-label="Holiday name" className="inline-input" maxLength="60" />
                <button className="btn btn-sm btn-primary" id="btnAddHoliday">Add</button>
              </div>
            </div>
            <div className="holiday-gen-bar">
              <span className="muted">Auto-fill weekends (Sundays &amp; 2nd Saturdays):</span>
              <div className="date-field date-field-compact is-empty">
                <input type="date" id="genStartDate" className="compact-date-input" aria-label="Weekend range start date" min="2000-01-01" max="2100-12-31" tabIndex={-1} aria-hidden="true" />
                <span className="date-placeholder" aria-hidden="true">Start date</span>
              </div>
              <div className="date-field date-field-compact is-empty">
                <input type="date" id="genEndDate" className="compact-date-input" aria-label="Weekend range end date" min="2000-01-01" max="2100-12-31" tabIndex={-1} aria-hidden="true" />
                <span className="date-placeholder" aria-hidden="true">End date</span>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" id="btnGenWeekends">Generate Weekends</button>
              <button type="button" className="btn btn-sm btn-danger-ghost" id="btnClearHolidays">Clear Holidays</button>
            </div>
            <div className="holiday-list" id="holidayList"></div>
          </div>

          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Sections (<span id="sectionCount">1</span>)</h2>
                <p className="muted">Starts with Section A. Add Section B, C, etc. anytime in future academic years and map students below.</p>
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn-sm btn-primary" id="btnAddSection">+ Add Section</button>
              </div>
            </div>
            <div className="section-chips" id="sectionChips"></div>
          </div>

          <div className="panel-card">
            <div className="card-header">
              <div>
                <h2>Student Roster (<span id="rosterCount">0</span> Students)</h2>
                <p className="muted">Map each student to their Section (A, B, C…). Names are never included in the downloaded Excel sheets.</p>
              </div>
              <div className="btn-row">
                <select id="rosterSectionFilter" className="scope-select" aria-label="Filter roster by section"></select>
                <input type="text" id="newStudentName" placeholder="Add student name..." aria-label="New student name" className="inline-input" maxLength="80" />
                <select id="newStudentYear" className="short-input" aria-label="Academic year for new student"></select>
                <select id="newStudentSection" className="short-input" aria-label="Section for new student"></select>
                <button className="btn btn-sm btn-primary" id="btnAddStudent">Add</button>
              </div>
            </div>
            <div className="search-bar-row">
              <div className="search-input-wrap">
                <input type="text" id="rosterStudentSearch" placeholder="Search student name..." aria-label="Search students in Student Roster" autoComplete="off" />
                <button type="button" className="search-clear-btn hidden" id="btnClearRosterSearch" aria-label="Clear search">&times;</button>
              </div>
              <span className="muted" id="rosterSearchCount"></span>
            </div>
            <div className="roster-grid" id="rosterGrid"></div>
          </div>
        </section>
      </main>

      <div id="toast" className="toast hidden" role="status" aria-live="polite"></div>
      <div id="calModal" className="cal-modal hidden" role="dialog" aria-modal="true" aria-label="Choose date">
        <div className="cal-backdrop" id="calBackdrop"></div>
        <div className="cal-card">
          <div className="cal-header">
            <button type="button" className="cal-nav-btn" id="calPrevMonth" aria-label="Previous month">&#8249;</button>
            <div className="cal-title" id="calTitle">December 2026</div>
            <button type="button" className="cal-nav-btn" id="calNextMonth" aria-label="Next month">&#8250;</button>
          </div>
          <div className="cal-weekdays" aria-hidden="true">
            <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
          </div>
          <div className="cal-days" id="calDays"></div>
          <div className="cal-footer">
            <button type="button" className="btn btn-sm btn-secondary" id="calClearBtn">Clear</button>
            <button type="button" className="btn btn-sm btn-secondary" id="calTodayBtn">Today</button>
            <button type="button" className="btn btn-sm btn-primary" id="calCloseBtn">Close</button>
          </div>
        </div>
      </div>
    </>
  );
}

