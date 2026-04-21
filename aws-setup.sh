#!/bin/bash
# =============================================================
#  Run this ONCE to provision all AWS resources
#  Prerequisites: AWS CLI configured, region ap-south-1
# =============================================================

REGION="ap-south-1"
APP_NAME="my-react-app"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "=== Creating CodeCommit repository ==="
aws codecommit create-repository \
  --repository-name $APP_NAME \
  --repository-description "React app synced from GitHub" \
  --region $REGION

echo "=== Creating S3 bucket for hosting ==="
aws s3 mb s3://${APP_NAME}-prod --region $REGION

aws s3api put-bucket-policy \
  --bucket ${APP_NAME}-prod \
  --policy '{
    "Version":"2012-10-17",
    "Statement":[{
      "Sid":"PublicReadGetObject",
      "Effect":"Allow",
      "Principal":"*",
      "Action":"s3:GetObject",
      "Resource":"arn:aws:s3:::'"${APP_NAME}-prod"'/*"
    }]
  }'

aws s3 website s3://${APP_NAME}-prod \
  --index-document index.html \
  --error-document index.html

echo "=== Creating S3 artifact bucket for CodePipeline ==="
aws s3 mb s3://${APP_NAME}-artifacts --region $REGION

echo "=== Creating IAM role for CodeBuild ==="
aws iam create-role \
  --role-name CodeBuildRole-${APP_NAME} \
  --assume-role-policy-document '{
    "Version":"2012-10-17",
    "Statement":[{
      "Effect":"Allow",
      "Principal":{"Service":"codebuild.amazonaws.com"},
      "Action":"sts:AssumeRole"
    }]
  }'

aws iam attach-role-policy \
  --role-name CodeBuildRole-${APP_NAME} \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess

echo "=== Creating CodeBuild project ==="
aws codebuild create-project \
  --name ${APP_NAME}-build \
  --source '{"type":"CODECOMMIT","location":"https://git-codecommit.'"$REGION"'.amazonaws.com/v1/repos/'"$APP_NAME"'"}' \
  --artifacts '{"type":"NO_ARTIFACTS"}' \
  --environment '{
    "type":"LINUX_CONTAINER",
    "image":"aws/codebuild/standard:7.0",
    "computeType":"BUILD_GENERAL1_SMALL",
    "environmentVariables":[
      {"name":"S3_BUCKET","value":"'"${APP_NAME}-prod"'"},
      {"name":"CF_DISTRIBUTION_ID","value":"YOUR_CF_ID_HERE"}
    ]
  }' \
  --service-role arn:aws:iam::${ACCOUNT_ID}:role/CodeBuildRole-${APP_NAME} \
  --region $REGION

echo "=== Creating IAM role for CodePipeline ==="
aws iam create-role \
  --role-name CodePipelineRole-${APP_NAME} \
  --assume-role-policy-document '{
    "Version":"2012-10-17",
    "Statement":[{
      "Effect":"Allow",
      "Principal":{"Service":"codepipeline.amazonaws.com"},
      "Action":"sts:AssumeRole"
    }]
  }'

aws iam attach-role-policy \
  --role-name CodePipelineRole-${APP_NAME} \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess

echo "=== Creating CodePipeline ==="
aws codepipeline create-pipeline \
  --pipeline '{
    "name":"'"$APP_NAME"'-pipeline",
    "roleArn":"arn:aws:iam::'"$ACCOUNT_ID"':role/CodePipelineRole-'"$APP_NAME"'",
    "artifactStore":{
      "type":"S3",
      "location":"'"${APP_NAME}-artifacts"'"
    },
    "stages":[
      {
        "name":"Source",
        "actions":[{
          "name":"Source",
          "actionTypeId":{"category":"Source","owner":"AWS","provider":"CodeCommit","version":"1"},
          "configuration":{
            "RepositoryName":"'"$APP_NAME"'",
            "BranchName":"main",
            "PollForSourceChanges":"false"
          },
          "outputArtifacts":[{"name":"SourceArtifact"}]
        }]
      },
      {
        "name":"Build",
        "actions":[{
          "name":"Build",
          "actionTypeId":{"category":"Build","owner":"AWS","provider":"CodeBuild","version":"1"},
          "configuration":{"ProjectName":"'"${APP_NAME}-build"'"},
          "inputArtifacts":[{"name":"SourceArtifact"}],
          "outputArtifacts":[{"name":"BuildArtifact"}]
        }]
      },
      {
        "name":"Deploy",
        "actions":[{
          "name":"Deploy",
          "actionTypeId":{"category":"Deploy","owner":"AWS","provider":"S3","version":"1"},
          "configuration":{
            "BucketName":"'"${APP_NAME}-prod"'",
            "Extract":"true"
          },
          "inputArtifacts":[{"name":"BuildArtifact"}]
        }]
      }
    ]
  }' \
  --region $REGION

echo ""
echo "=== DONE! ==="
echo "CodeCommit URL: https://git-codecommit.${REGION}.amazonaws.com/v1/repos/${APP_NAME}"
echo "S3 Website URL: http://${APP_NAME}-prod.s3-website.${REGION}.amazonaws.com"
echo "Next: Add AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY to GitHub Secrets"
