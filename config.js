// ============================================================
// SETTINGS OF THE STUDY: this is the only file to edit
// ============================================================

const CONFIG = {
  // Experiment ID given by DataPipe (pipe.jspsych.org).
  // Leave empty ("") to test on your own computer:
  // the data file is then downloaded at the end instead of being sent to the OSF.
  DATAPIPE_ID: "x7IitQ3a6KvN",

  // Condition numbers given by DataPipe (condition assignment with 2 conditions).
  // Condition 0 shows the Branded set, condition 1 shows the Blinded set.
  SETS: ["branded", "blinded"],

  // Limits on the number of groups (protocol, section 6).
  MIN_GROUPS: 2,
  MAX_GROUPS: 23,

  // The 24 bottles. "file" is the name of the photo in images/branded/ AND images/blinded/
  // (the same file name in both folders). "code" is the random three-digit code
  // recorded in the data. File names must not contain any brand name.
  BOTTLES: [
    { file: "bottle01.jpg", code: "221" },
    { file: "bottle02.jpg", code: "427" },
    { file: "bottle03.jpg", code: "614" },
    { file: "bottle04.jpg", code: "624" },
    { file: "bottle05.jpg", code: "762" },
    { file: "bottle06.jpg", code: "980" },
    { file: "bottle07.jpg", code: "205" },
    { file: "bottle08.jpg", code: "328" },
    { file: "bottle09.jpg", code: "715" },
    { file: "bottle10.jpg", code: "736" },
    { file: "bottle11.jpg", code: "669" },
    { file: "bottle12.jpg", code: "530" },
    { file: "bottle13.jpg", code: "902" },
    { file: "bottle14.jpg", code: "686" },
    { file: "bottle15.jpg", code: "660" },
    { file: "bottle16.jpg", code: "962" },
    { file: "bottle17.jpg", code: "848" },
    { file: "bottle18.jpg", code: "895" },
    { file: "bottle19.jpg", code: "886" },
    { file: "bottle20.jpg", code: "602" },
    { file: "bottle21.jpg", code: "869" },
    { file: "bottle22.jpg", code: "891" },
    { file: "bottle23.jpg", code: "700" },
    { file: "bottle24.jpg", code: "551" }
  ]
};
